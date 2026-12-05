# تشغيل بناء ETAA من GitHub

## ما داخل الحزمة

- تطبيق Expo/React Native/TypeScript بكاميرا خلفية وHUD بسيط.
- ملفات VisionCamera وNitro وWorklets المثبتة الإصدارات في `package.json` و`package-lock.json`.
- `app.json` مع تصريح الكاميرا، و`expo-build-properties` الذي يضبط `minSdkVersion` إلى 26 أثناء Expo Prebuild.
- `eas.json` بسيط اختياري. لا يستعمله workflow المحلي.
- `.github/workflows/build.yml` لبناء APK ورفعه كـArtifact.

## رفع المشروع باستخدام هاتف Android وTermux

1. نزّل `ETAA_Stage1_Foundation.zip` إلى مجلد التنزيلات في هاتفك، ثم افتح Termux وامنحه صلاحية الوصول إلى الملفات عند الطلب:

   ```sh
   termux-setup-storage
   pkg install unzip git
   ```

2. فك الأرشيف وادخل مجلد المشروع. إذا كان الأرشيف في Downloads:

   ```sh
   cd ~/storage/downloads
   unzip -q ETAA_Stage1_Foundation.zip -d etaa-upload
   cd etaa-upload/ETAA_Stage1_Foundation
   ```

3. أنشئ مستودعاً فارغاً في GitHub دون إضافة README أو `.gitignore`، ثم اربطه وادفع ملفات المشروع. استبدل `USERNAME` و`REPOSITORY` باسم حسابك واسم المستودع:

   ```sh
   git init -b main
   git add .
   git commit -m "Add ETAA Stage 1 foundation"
   git remote add origin https://github.com/USERNAME/REPOSITORY.git
   git push -u origin main
   ```

   سيطلب GitHub تسجيل الدخول. استخدم وسيلة المصادقة التي تختارها؛ لا تضع كلمة مرورك أو رمز وصول في ملفات المشروع أو في المحادثة.

4. افتح صفحة المستودع في GitHub ثم **Actions**. اختر **Build ETAA Stage 1 APK**. يبدأ البناء تلقائياً عند الدفع إلى `main`، ويمكن أيضاً تشغيله من **Run workflow**.
5. بعد نجاح التشغيل، افتح التشغيل نفسه ونزّل Artifact الذي يبدأ اسمه بـ`ETAA-Stage1-APK-`.

## ماذا ينفذ workflow؟

يثبت Node.js 22.13.0 وJava 17 ويجهّز Android SDK Platform 37. ينشئ Swap بحجم 8 GiB، ثم ينفذ `npm ci` و`npx expo prebuild --platform android --clean --no-install --non-interactive` و`./gradlew assembleRelease --no-daemon --max-workers=2`. أخيراً يرفع ملف APK الناتج إلى GitHub Actions لمدة 14 يوماً.

## ملاحظات مهمة

- يجب أن يكون الملف موجوداً في المستودع عند المسار `.github/workflows/build.yml`، لا ترفع ملف ZIP وحده وتتوقع أن يبدأ Actions.
- Swap مساحة قرص تستخدم كذاكرة مساعدة وليست ذاكرة RAM إضافية فعلية، ولا تضمن النجاح إذا كان سبب التعثر خطأ اعتماديات أو نقص مساحة التخزين.
- ملف APK الناتج Artifact للتنزيل. لا يجهز هذا المشروع مفتاح توقيع خاصاً للنشر على Google Play.
- لم يُشغّل التطبيق أو البناء أو TypeScript checker أو أي اختبار في بيئة إعداد الملفات.
