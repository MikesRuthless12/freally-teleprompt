# Freally Teleprompt — العربية (Arabic).
#
# Translated from en.ftl: same keys, same order. `npm run i18n:lint` fails the
# build on any drift. Placeables and the literal " -- " token are app syntax and
# must survive translation untouched.

## App shell
app-name = Freally Teleprompt
toolbar-library = النصوص
toolbar-import = استيراد
toolbar-find = بحث
toolbar-shortcuts = الاختصارات
toolbar-projector = فتح جهاز العرض
toolbar-settings = الإعدادات
toolbar-about = حول
toolbar-bug-report = الإبلاغ عن مشكلة
toolbar-updates = التحقق من التحديثات

## Window controls (the app draws its own title bar)
window-minimize = تصغير
window-maximize = تكبير
window-restore = استعادة
window-close = إغلاق

## System tray
tray-show = إظهار Freally Teleprompt
tray-quit = إنهاء

## About
about-version = الإصدار { $version }
about-tagline = ملقّن نصوص يعمل محليًا لصنّاع المحتوى والمحاضرين والمؤدّين. محرّك واحد قائم على الأحرف يُبقي المعاينة وجهاز العرض والمزامنة الشبكية على الكلمة نفسها.
about-privacy = بلا ذكاء اصطناعي، وبلا حساب، وبلا تتبّع. تبقى نصوصك على جهازك.
about-copyright = © 2026 Mike Weaver. برنامج حر بموجب AGPL-3.0.
about-website = الموقع
about-source = الشيفرة المصدرية
about-close = إغلاق

## Transport
transport-play = تشغيل
transport-pause = إيقاف مؤقت
transport-stop = إيقاف
transport-restart = العودة إلى البداية
transport-rewind = خطوة للخلف
transport-forward = خطوة للأمام
transport-slower = أبطأ
transport-faster = أسرع
transport-seek = التنقل داخل النص

## Editor
editor-label = النص
editor-dictate = إملاء
editor-dictate-stop = إيقاف الإملاء
editor-dictate-hint = اضغط على تسجيل لبدء الإملاء
editor-dictate-hint-stop = اضغط على إيقاف لإنهاء الإملاء
editor-placeholder = اكتب نصك أو الصقه هنا. استخدم " -- " لإضافة وقفة، أو " --2 " للتوقف مدة ثانيتين.
editor-caesura-hint = اكتب -- لإضافة وقفة
editor-est-time = زمن القراءة { $time }
editor-speed = السرعة (حرف في الثانية)
editor-speed-bpm = السرعة (BPM)
editor-bpm-mode = وضع BPM (غناء)
editor-read-aloud = القراءة بصوت عالٍ باستخدام تركيب الكلام الخاص بنظام التشغيل
editor-save-failed = تعذّر الحفظ: { $error }

## Script library
library-title = النصوص
library-new = جديد
library-new-placeholder = سمِّ نصًا جديدًا
library-empty = لا توجد نصوص بعد. سمِّ واحدًا في الأعلى للبدء.
library-open = فتح
library-current = مفتوح
library-rename = إعادة تسمية
library-save-name = حفظ
library-delete = حذف
library-delete-confirm = هل تريد حذفه؟
library-delete-yes = نعم
library-delete-no = لا
library-close = إغلاق

## Projector
projector-title = فتح جهاز العرض
projector-display = الشاشة
projector-windowed = نافذة عائمة (هذه الشاشة)
projector-display-option = الشاشة { $n } — { $w }×{ $h }
projector-primary = (رئيسية)
projector-fill = ملء الشاشة بالكامل
projector-mirror = عكس أفقيًا (لزجاج مقسّم الأشعة)
projector-mirror-hint = فعِّل هذا فقط إذا كانت القراءة عبر زجاج التلقين، فهو يعكس الصورة.
projector-open = فتح
projector-cancel = إلغاء
projector-exit-hint = اضغط Esc للخروج
projector-window-title = Freally Teleprompt — جهاز العرض

## Prompter surface
teleprompter-empty = لم يُحمَّل أي نص بعد. افتح واحدًا من «النصوص» أو ابدأ الكتابة على اليسار.

## Settings
settings-title = الإعدادات
settings-search-placeholder = بحث في الإعدادات…
settings-search-none = لا توجد إعدادات مطابقة.
settings-changed = تغيّر منذ الفتح
settings-ok = موافق
settings-cat-general = عام
settings-cat-editor = المحرر
settings-cat-reading = القراءة
settings-cat-appearance = المظهر
settings-cat-projector = جهاز العرض
settings-cat-network = الشبكة
settings-language = اللغة
settings-language-auto = مثل نظامي
settings-theme = السمة
settings-theme-system = مثل نظامي
settings-theme-dark = داكن
settings-theme-light = فاتح
settings-window-section = النافذة
settings-minimize-to-tray = التصغير إلى شريط النظام
settings-minimize-to-tray-note = يُخفي زر التصغير النافذة بدل إرسالها إلى شريط المهام. انقر أيقونة شريط النظام لإعادتها. لا توجد الأيقونة إلا ما دامت النافذة مخفية، وتختفي بمجرد استعادتها.
settings-autocomplete-section = الإكمال التلقائي
settings-autocomplete = اقتراح الكلمات أثناء الكتابة
settings-autocomplete-note = يظهر النص المقترح باهتًا أمام المؤشر. اضغط Tab لقبوله أو Esc لتجاهله. تأتي الاقتراحات من قوائم كلمات داخل التطبيق — لا يُرسل أي شيء تكتبه إلى أي مكان.
settings-autocomplete-language = لغة الاقتراحات
settings-autocomplete-language-auto = نفس لغة التطبيق
settings-lan-off-hint = المزامنة مُعطّلة. فعِّلها ثم اضغط «تطبيق» للحصول على رابط ورمز QR.
settings-section-reading = القراءة
settings-speed = سرعة القراءة — { $value } حرفًا في الثانية
settings-font-size = حجم الخط — { $value } بكسل
settings-caesura = الوقفة الافتراضية لـ " -- " — { $value } ثانية
settings-countdown = العد التنازلي قبل البدء — { $value } ثانية
settings-section-appearance = المظهر
settings-font-family = الخط
settings-font-system = خط النظام
settings-font-sans = بدون زخارف
settings-font-serif = بزخارف
settings-font-mono = ثابت العرض
settings-font-rounded = مستدير
settings-font-slab = عريض الزخارف
settings-font-weight = سماكة الخط
settings-text-color = لون النص
settings-line-height = تباعد الأسطر — { $value }
settings-margins = الهوامش الجانبية — { $value } ٪
settings-guide = خط القراءة — { $value } ٪ من الأعلى
settings-section-projector = جهاز العرض
settings-mirror = عكس صورة العارض (لزجاج مقسّم الأشعة)
settings-section-mirror = المزامنة عبر شبكتي
settings-lan-enabled = مزامنة النص مع الأجهزة على شبكتي
settings-lan-all-interfaces = السماح لأجهزة أخرى، وليس هذا الحاسوب فقط
settings-lan-warning = يحمل الرابط مفتاحًا لمرة واحدة وهو غير مشفَّر، لذا استخدمه فقط على شبكة تثق بها. المزامنة للقراءة فقط، ولا يُرفع نصك إلى أي مكان.
settings-lan-port = المنفذ
settings-lan-open = فتح في المتصفح
settings-lan-open-hint = امسح الرمز، أو افتح هذا الرابط على أي جهاز في الشبكة نفسها.
settings-lan-failed = تعذّر بدء المزامنة: { $error }
mirror-qr-aria = رمز QR لرابط المزامنة
settings-cancel = إلغاء
settings-apply = تطبيق

## Onboarding tour (FT-50)
tour-step = { $n } من { $total }
tour-skip = تخطٍّ
tour-back = رجوع
tour-next = التالي
tour-done = ابدأ الكتابة
tour-welcome-title = أهلًا بك في Freally Teleprompt
tour-welcome-body = ملقّن نصوص يعمل بالكامل على جهازك أنت. بلا حساب، بلا سحابة، بلا ذكاء اصطناعي، وبلا اشتراك. يستغرق هذا نحو دقيقة — اضغط «تخطٍّ» متى شئت، ويمكنك تشغيله مرة أخرى من الإعدادات.
tour-write-title = اكتب نصّك
tour-write-body = اكتب أو الصق في الجهة اليمنى. افتح «النصوص» للاحتفاظ بأكثر من نص؛ وكل ما تكتبه يُحفظ أولًا بأول. شرطتان تعنيان وقفة تريد أن تطيلها، والاقتراحات الباهتة أمام المؤشر تُكمل لك الكلمات الطويلة.
tour-read-title = اضبط إيقاعك
tour-read-body = السرعة إيقاع قراءة حقيقي — عدد الأحرف في الثانية — أو انتقل إلى BPM إن كنت تؤدّي الراب أو تغنّي على إيقاع. التشغيل والإيقاف المؤقت والإرجاع أسفل المحرّر، أو انقر أي كلمة في المعاينة لتبدأ منها. الكلمة المضيئة تبقى دائمًا على سطر القراءة.
tour-show-title = اعرضه على من يقرأ
tour-show-body = يضع العارض النص على شاشة ثانية، مقلوبًا للزجاج شبه العاكس إن كنت تقرأ من خلاله، أو منسوخًا إلى هاتف على شبكتك أنت. وكل ما عدا ذلك — الخط واللون والهوامش واللغة والسمة — خلف رمز الترس في شريط العنوان.
settings-tour-section = البداية
settings-tour-replay = أعد عرض الجولة
settings-tour-replay-note = يعيد تشغيل التعريف المكوَّن من أربع خطوات بالمحرّر وأدوات الإيقاع والعارض. تُغلق الإعدادات أولًا لكي ترى ما تشير إليه.

## First-run agreement
eula-title = اتفاقية ترخيص المستخدم النهائي
eula-version = الإصدار { $version }
eula-intro = يُرجى قراءة هذه الاتفاقية. عليك قبولها قبل استخدام Freally Teleprompt.
eula-scroll-hint = مرّر إلى النهاية للمتابعة.
eula-thanks = شكرًا لقراءتك.
eula-agree = أوافق
eula-decline = رفض وخروج

## Problem report
bug-title = الإبلاغ عن مشكلة
bug-intro = لا يُرسَل أي شيء تلقائيًا. أنت تختار طريقة الإرسال، ويمكنك قراءة النص كاملًا أدناه أولًا.
bug-picture-ready = صورة لهذه النافذة موجودة في الحافظة. بعد فتح المشكلة أو الرسالة، اضغط Ctrl+V (أو Cmd+V على Mac) داخل نصها لإضافتها.
bug-crash-attached = توقّف Freally Teleprompt بشكل غير متوقع في المرة السابقة. التفاصيل مرفقة أدناه.
bug-what-happened = ماذا حدث؟
bug-what-happened-placeholder = ماذا كنت تفعل عندما حدثت المشكلة؟
bug-preview-label = ما سيُرسَل بالضبط
bug-open-github = فتح مشكلة على GitHub
bug-compose-gmail = إنشاء رسالة في Gmail
bug-send-email = الإرسال بالبريد الإلكتروني
bug-copy = نسخ التقرير
bug-copied = تم النسخ
bug-dismiss-crash = تجاهل التعطّل
bug-close = إغلاق

## Updates
updates-title = يتوفر تحديث
updates-available = يتوفر الإصدار { $version } من Freally Teleprompt. لديك الإصدار { $current }.
updates-notes-label = الجديد في هذا الإصدار
updates-yes = نعم، حدّث الآن
updates-no = لا، ليس الآن
updates-installing = جارٍ التنزيل والتثبيت…
updates-none = أنت على أحدث إصدار.
updates-error = تعذّر التحقق من التحديثات.
updates-checking = جارٍ البحث عن تحديثات…

## Startup
startup-failed = تعذّر تشغيل Freally Teleprompt.

## Voice control (FT-31)
settings-cat-voice = الصوت
settings-dictation-enabled = اكتب النص بصوتي
settings-dictation-note = اضغط زر التسجيل فوق النص وسيُكتب ما تقوله فيه. يتم التعرف على الكلام على هذا الجهاز — بلا حساب، وبلا اتصال بالشبكة، ولا يُحفظ ما تقوله في أي ملف. الميكروفون مفتوح أثناء التسجيل فقط. وإذا كان النص متزامنًا مع الأجهزة على شبكتك، فإن الكلمات المُملاة تصل إليها فور كتابتها، تمامًا مثل أي شيء تكتبه.
settings-dictation-unavailable-model = نموذج الكلام غير مثبَّت، لذا لا يمكن تشغيل الإملاء.
settings-dictation-unavailable-build = الإملاء غير متوفر في هذه النسخة.

## Musical time (FT-N03 / FT-N04)
tempo-bar-beat = المازورة { $bar } · { $beat }
tempo-count-in = العدّ التمهيدي { $count }

## Rehearsal and pace (FT-N01 / FT-N05)
editor-rehearse = تدرَّب وقِس زمن قراءتي
pace-behind = متأخر بمقدار { $time }
pace-ahead = متقدم بمقدار { $time }
rehearsal-title = تقرير التدريب
rehearsal-empty = لم يُقَس شيء بعد. شغّل هذا، وشغّل النص كاملًا، ثم أوقفه.
rehearsal-col-section = المقطع
rehearsal-col-planned = المخطط
rehearsal-col-actual = الفعلي
rehearsal-col-delta = الفرق
rehearsal-unfinished = لم يكتمل
rehearsal-suggest = قرأت هذا بنحو { $to } حرفًا في الثانية، لا { $from }.
rehearsal-suggest-apply = استخدم تلك السرعة
rehearsal-close = إغلاق

## Timing, calibration and skipped words (FT-N02 / FT-M02)
settings-cat-timing = التوقيت
settings-tempo-section = الإيقاع
settings-metronome = تشغيل نقرة على الإيقاع الحالي
settings-metronome-note = نقرة خافتة على كل ضربة أثناء تمرير النص، مع تشديد على أول ضربة في المازورة. يتحول العد التنازلي للبدء إلى عدٍّ تمهيدي. التطبيق يولّد الصوت بنفسه — لا يُنزَّل أي شيء.
settings-beats-per-bar = الضربات في المازورة
settings-calibration-section = إيقاعك أنت
settings-chars-per-beat = { $value } حرفًا لكل ضربة
settings-chars-per-beat-note = يتحول الإيقاع إلى سرعة قراءة عبر رقم واحد: كم حرفًا تقطع في الضربة. انقر على الإيقاع الذي تؤدي به، فيُقاس الرقم من سرعة قراءتك بدل افتراضه.
settings-tap-tempo = انقر
settings-tap-hint = انقر ثلاث مرات أو أكثر
settings-tap-bpm = المقيس: { $bpm } BPM
settings-tap-apply = استخدم هذا الإيقاع
settings-tap-reset = العودة إلى الافتراضي
settings-skip-section = كلمات لا تؤديها
settings-skip-words = كلمات تُتخطّى
settings-skip-words-note = واحدة في كل سطر. السطر الذي لا يحوي سوى إحداها — اللازمة، المقطع 1، الجسر — لا يكلّف وقتًا البتة، فتبقى كلماتك على المازورة التي كتبتها لها. الكلمة نفسها داخل سطر حقيقي تتخطى نفسها فقط. تظل ظاهرة على الشاشة بلون باهت، والقراءة الجهرية لا تنطقها أبدًا.
settings-skip-words-placeholder = كلمة واحدة في كل سطر

## Document import (FT-M01)
import-title = استيراد مستند
import-choose = اختيار مستند...
import-hint = Word أو RTF أو PDF أو نص عادي أو Markdown.
import-filter = المستندات
import-reading = جارٍ قراءة المستند...
import-format-txt = نص عادي
import-format-markdown = Markdown
import-format-docx = مستند Word
import-format-rtf = RTF
import-format-pdf = PDF
import-summary = تمت قراءة { $format }: { $chars } حرفًا في { $paragraphs } فقرة.
import-flattened = جرى تبسيط الخط العريض والمائل والخطوط والألوان إلى نص عادي للملقّن.
import-truncated = كان المستند أطول مما يسمح به النص، فتم اقتطاعه.
import-nothing-dropped = لم يُترك شيء آخر.
import-not-itemised = لا يمكن سرد محتويات ملف PDF - قارن النص بالأصل.
import-drop-encoding = لم يُحفظ الملف بترميز يونيكود، فقُرئ على أنه نص أوروبي غربي.
import-drop-images = الصور المتروكة: { $count }
import-drop-footnotes = الحواشي المتروكة: { $count }
import-drop-comments = التعليقات المتروكة: { $count }
import-drop-headersFooters = الرؤوس والتذييلات المتروكة: { $count }
import-drop-linkTargets = عناوين الروابط المتروكة (يبقى النص): { $count }
import-drop-objects = الكائنات المضمَّنة المتروكة: { $count }
import-preview = نص الملقّن
import-name = حفظ باسم
import-confirm = استيراد
import-cancel = إلغاء

## Find and replace (FT-M07)
find-title = بحث واستبدال
find-what = بحث
find-with = استبدال بـ
find-case = مطابقة حالة الأحرف
find-whole-word = الكلمات الكاملة فقط
find-count = { $at } من { $total }
find-none = لا توجد نتائج
find-replaced = جرى استبدال { $count }
find-previous = السابق
find-next = التالي
find-replace = استبدال
find-replace-all = استبدال الكل
find-close = إغلاق

## الاختصارات ودواسات القدم والاختصارات على مستوى النظام (FT-M04 / FT-M13 / FT-M16)
shortcuts-title = الاختصارات والدواسات
shortcuts-intro = اضغط على أي تعيين لتغييره، ثم اضغط المفتاح أو زر جهاز التحكم أو الدواسة التي تريدها. تعمل اختصارات «داخل التطبيق» ما دام Freally Teleprompt في المقدمة، أما اختصارات «في أي مكان» فتعمل أينما كنت.
shortcuts-search = ابحث في الأوامر والمفاتيح
shortcuts-command = الأمر
shortcuts-in-app = داخل التطبيق
shortcuts-global = في أي مكان
shortcuts-window-only = داخل التطبيق فقط
shortcuts-no-matches = لا توجد أوامر مطابقة.
shortcuts-listening = اضغط مفتاحًا لـ { $command }، أو Esc للإلغاء
shortcuts-listening-short = اضغط مفتاحًا…
shortcuts-rebind = تغيير تعيين { $command }
shortcuts-clear = مسح تعيين { $command }
shortcuts-conflict = معيَّن أيضًا لـ { $others }
shortcuts-not-registered = يستخدم برنامج آخر هذا المفتاح ({ $reason })
shortcuts-wayland = لا يسمح Wayland للتطبيقات بحجز المفاتيح على مستوى النظام، لذا قد لا تعمل تعيينات «في أي مكان» في هذه الجلسة.
shortcuts-reset = استعادة الإعدادات الافتراضية
shortcuts-cancel = إلغاء
shortcuts-apply = تطبيق
cmd-play-pause = تشغيل / إيقاف مؤقت
cmd-stop = إيقاف
cmd-top = العودة إلى البداية
cmd-faster = أسرع
cmd-slower = أبطأ
cmd-step-back = خطوة إلى الخلف
cmd-step-forward = خطوة إلى الأمام
cmd-next-marker = القسم التالي
cmd-prev-marker = القسم السابق
cmd-find = بحث واستبدال

## Section markers (FT-M05)
marker-list = الانتقال إلى قسم
marker-previous = القسم السابق
marker-next = القسم التالي
marker-none-yet = قبل أول علامة

## Script statistics (FT-M03)
stats-counts = { $words } كلمة، { $chars } حرفًا
stats-long-line = السطر { $line } طويل جدًا ({ $chars } حرفًا)

# Settings ▸ Accessibility (2026-12-05)
settings-cat-accessibility = إمكانية الوصول
settings-color-vision = رؤية الألوان
settings-color-vision-none = قياسي
settings-color-vision-red-green = أحمر-أخضر
settings-color-vision-blue-yellow = أزرق-أصفر
settings-color-vision-mono = أحادي اللون
settings-contrast = التباين
settings-contrast-system = اتّباع النظام
settings-contrast-normal = عادي
settings-contrast-high = عالٍ
settings-motion = الحركة
settings-motion-system = اتّباع النظام
settings-motion-on = مخفّضة
settings-motion-off = كاملة
settings-text-size = حجم النص — { $value } ٪
settings-accessibility-hint = يُعاد تلوين الألوان ذات المعنى وفق الوضع الذي تختاره؛ ولكل معنى كلمة أو علامة أيضًا.
