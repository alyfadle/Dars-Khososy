# منصة المدرس الذكية PRO V3 — حزمة GitHub الكاملة

تم تجهيز جميع الملفات اللازمة للرفع على **GitHub** وتشغيل **GitHub Actions** لبناء ملف الأندرويد `app-debug.apk` تلقائياً، بالإضافة إلى دعم تشغيل التطبيق كـ **PWA** على المتصفح.

## محتويات الحزمة:
1. `www/index.html` — التطبيق الكامل بجميع الأقسام والثيمات وتبويب الإعدادات المرتب وتوقيع **براند ستور — م. علي فضل**.
2. `www/manifest.json` و `www/sw.js` و `www/icon.svg` — إعدادات الـ PWA والأيقونة والعمل دون إنترنت.
3. `android-wrapper/capacitor.config.json` و `android-wrapper/package.json` — تغليف التطبيق لأندرويد عبر Capacitor.
4. `.github/workflows/build-apk.yml` — سير عمل GitHub Actions لبناء الـ APK تلقائياً وإرفاقه في تبويب **Actions -> Artifacts** باسم `smart-tutor-pro-v3-debug-apk`.

## خطوات الرفع على GitHub بدون أخطاء:
1. أنشئ Repository جديد على GitHub (مثلاً باسم `smart-tutor-pro-v3`).
2. ارفع جميع محتويات مجلد `github_bundle` (بما في ذلك مجلد `.github/workflows/build-apk.yml` المخفي).
3. ادخل على تبويب **Actions** في المستودع، وإذا لم يبدأ البناء تلقائياً اضغط **Run workflow**.
4. بعد انتهاء التنفيذ باللون الأخضر، افتح الـ Workflow واضغط على `smart-tutor-pro-v3-debug-apk` لتحميل ملف الـ APK.

---
تم التصميم بواسطة **براند ستور** | **م. علي فضل** | `01020242976 - 01145490778`
