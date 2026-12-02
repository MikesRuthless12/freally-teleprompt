//! The microphone seam.
//!
//! [`AudioSource`] is all this crate knows about capture: a pull of mono `f32`
//! samples. The host app supplies the real (cpal) implementation in FT-31, which
//! keeps platform audio dependencies — and the "audio never leaves the device,
//! never touches disk" guarantee — out of this crate and at the integration
//! layer where they belong.

/// A pull-based source of mono `f32` audio samples in `[-1.0, 1.0]`.
pub trait AudioSource {
    /// Sample rate of the samples this source yields, in Hz.
    fn sample_rate(&self) -> u32;

    /// Append the next block of samples to `out`. Returns `false` when a finite
    /// source is exhausted; a live microphone returns `true` indefinitely.
    fn read(&mut self, out: &mut Vec<f32>) -> bool;
}

/// An in-memory [`AudioSource`] over a fixed buffer — for offline processing of
/// a recorded clip, tests, and worked examples.
pub struct SliceSource<'a> {
    samples: &'a [f32],
    sample_rate: u32,
    pos: usize,
    block: usize,
}

impl<'a> SliceSource<'a> {
    /// Yield `samples` in blocks of 1024.
    pub fn new(samples: &'a [f32], sample_rate: u32) -> Self {
        Self {
            samples,
            sample_rate,
            pos: 0,
            block: 1024,
        }
    }
}

impl AudioSource for SliceSource<'_> {
    fn sample_rate(&self) -> u32 {
        self.sample_rate
    }

    fn read(&mut self, out: &mut Vec<f32>) -> bool {
        if self.pos >= self.samples.len() {
            return false;
        }
        let end = (self.pos + self.block).min(self.samples.len());
        out.extend_from_slice(&self.samples[self.pos..end]);
        self.pos = end;
        true
    }
}

#[cfg(feature = "capture-cpal")]
pub use cpal_backend::CpalSource;

/// One read from a live capture feed: wait up to `wait` for a block, then take
/// whatever else is queued. False once the stream has closed, or once the
/// device is `gone` and everything it captured has been handed over.
///
/// `gone` is set by the stream's error callback. Where the backend keeps the
/// stream's callback alive after the device goes (CoreAudio, ALSA), the
/// channel never closes, and the read waited forever with the device gone
/// (Gemini's review, B-14). WASAPI ends its capture thread, which closes the
/// channel, so Windows already ended.
#[cfg_attr(not(feature = "capture-cpal"), allow(dead_code))]
fn read_feed(
    rx: &std::sync::mpsc::Receiver<Vec<f32>>,
    gone: &std::sync::atomic::AtomicBool,
    wait: std::time::Duration,
    out: &mut Vec<f32>,
) -> bool {
    use std::sync::mpsc::RecvTimeoutError;
    let before = out.len();
    match rx.recv_timeout(wait) {
        Ok(block) => out.extend_from_slice(&block),
        Err(RecvTimeoutError::Timeout) => {}
        Err(RecvTimeoutError::Disconnected) => return false,
    }
    while let Ok(block) = rx.try_recv() {
        out.extend_from_slice(&block);
    }
    !(out.len() == before && gone.load(std::sync::atomic::Ordering::Acquire))
}

#[cfg(test)]
mod feed_tests {
    use super::read_feed;
    use std::sync::atomic::AtomicBool;
    use std::sync::mpsc::channel;
    use std::time::Duration;

    const WAIT: Duration = Duration::from_millis(5);

    /// B-14 (Gemini, 2026-12-01): a device unplugged mid-read. Where the
    /// backend keeps the stream's callback alive (CoreAudio, ALSA), the
    /// channel never closes, and the read waited forever with the device gone.
    #[test]
    fn a_device_gone_ends_the_feed_once_its_audio_is_handed_over() {
        let (tx, rx) = channel::<Vec<f32>>();
        let gone = AtomicBool::new(false);
        let mut out = Vec::new();

        // Live, nothing yet: keep waiting.
        assert!(read_feed(&rx, &gone, WAIT, &mut out));

        // The last block captured, then the device goes: the block first.
        tx.send(vec![0.5; 4]).unwrap();
        gone.store(true, std::sync::atomic::Ordering::Release);
        assert!(read_feed(&rx, &gone, WAIT, &mut out));
        assert_eq!(out, vec![0.5; 4]);

        // Nothing more will come: the feed has ended, sender alive or not.
        assert!(!read_feed(&rx, &gone, WAIT, &mut out));
        drop(tx);
    }

    #[test]
    fn a_closed_stream_ends_the_feed() {
        let (tx, rx) = channel::<Vec<f32>>();
        drop(tx);
        assert!(!read_feed(
            &rx,
            &AtomicBool::new(false),
            WAIT,
            &mut Vec::new()
        ));
    }
}

/// The live-microphone [`AudioSource`], behind the `capture-cpal` feature.
///
/// It opens the default input device through cpal — which is a thin binding over
/// the OS's own audio API (WASAPI / CoreAudio / ALSA), not a bundled engine —
/// downmixes to mono `f32`, and hands blocks to the reader. **No sample is ever
/// written to disk**; audio lives only in the channel and is dropped once read.
#[cfg(feature = "capture-cpal")]
mod cpal_backend {
    use super::AudioSource;
    use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
    use std::sync::atomic::{AtomicBool, Ordering};
    use std::sync::mpsc::Receiver;
    use std::sync::Arc;
    use std::time::Duration;

    /// A live capture stream. Not `Send` (a cpal `Stream` is not, on Windows), so
    /// it is created and read on the one thread that owns the capture session.
    pub struct CpalSource {
        // Held only to keep the stream alive; dropping it stops capture.
        _stream: cpal::Stream,
        rx: Receiver<Vec<f32>>,
        /// Set when the stream reports its device gone (unplugged).
        gone: Arc<AtomicBool>,
        sample_rate: u32,
    }

    impl CpalSource {
        /// Open the system default input device and start capturing.
        pub fn new() -> Result<Self, String> {
            let host = cpal::default_host();
            let device = host
                .default_input_device()
                .ok_or_else(|| "no microphone / input device found".to_string())?;
            let supported = device
                .default_input_config()
                .map_err(|e| format!("no default input config: {e}"))?;
            let sample_rate = supported.sample_rate().0;
            let channels = supported.channels() as usize;
            let sample_format = supported.sample_format();
            let config: cpal::StreamConfig = supported.into();

            let (tx, rx) = std::sync::mpsc::channel::<Vec<f32>>();
            let gone = Arc::new(AtomicBool::new(false));
            let err_fn = {
                let gone = Arc::clone(&gone);
                move |e: cpal::StreamError| {
                    if matches!(e, cpal::StreamError::DeviceNotAvailable) {
                        gone.store(true, Ordering::Release);
                    }
                    eprintln!("voice: input stream error: {e}");
                }
            };

            let stream = match sample_format {
                cpal::SampleFormat::F32 => device.build_input_stream(
                    &config,
                    move |data: &[f32], _| {
                        let _ = tx.send(downmix(data, channels, |s| s));
                    },
                    err_fn,
                    None,
                ),
                cpal::SampleFormat::I16 => device.build_input_stream(
                    &config,
                    move |data: &[i16], _| {
                        let _ = tx.send(downmix(data, channels, |s| s as f32 / 32768.0));
                    },
                    err_fn,
                    None,
                ),
                cpal::SampleFormat::U16 => device.build_input_stream(
                    &config,
                    move |data: &[u16], _| {
                        let _ =
                            tx.send(downmix(data, channels, |s| (s as f32 - 32768.0) / 32768.0));
                    },
                    err_fn,
                    None,
                ),
                other => return Err(format!("unsupported input sample format: {other:?}")),
            }
            .map_err(|e| format!("could not open input stream: {e}"))?;

            stream
                .play()
                .map_err(|e| format!("could not start capture: {e}"))?;
            Ok(Self {
                _stream: stream,
                rx,
                gone,
                sample_rate,
            })
        }
    }

    /// Interleaved multi-channel samples → mono `f32` by averaging channels.
    fn downmix<T: Copy>(data: &[T], channels: usize, to_f32: impl Fn(T) -> f32) -> Vec<f32> {
        if channels <= 1 {
            return data.iter().map(|&s| to_f32(s)).collect();
        }
        data.chunks(channels)
            .map(|frame| frame.iter().map(|&s| to_f32(s)).sum::<f32>() / channels as f32)
            .collect()
    }

    impl AudioSource for CpalSource {
        fn sample_rate(&self) -> u32 {
            self.sample_rate
        }

        fn read(&mut self, out: &mut Vec<f32>) -> bool {
            // Block briefly so the listen loop can poll its stop flag ~10×/sec,
            // then drain whatever else is already queued.
            super::read_feed(&self.rx, &self.gone, Duration::from_millis(100), out)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn slice_source_yields_every_sample_then_stops() {
        let data: Vec<f32> = (0..2500).map(|i| i as f32).collect();
        let mut src = SliceSource::new(&data, 16_000);
        assert_eq!(src.sample_rate(), 16_000);
        let mut got = Vec::new();
        while src.read(&mut got) {}
        assert_eq!(got, data);
        // Exhausted source keeps returning false without appending.
        let len = got.len();
        assert!(!src.read(&mut got));
        assert_eq!(got.len(), len);
    }
}
