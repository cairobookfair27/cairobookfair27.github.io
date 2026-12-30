# دليلك لمعرض القاهرة الدولي للكتاب 2027

موقع لزوار المعرض: خرائط القاعات الست، جولة مقترحة، ومقارنة أسعار الكتب أونلاين.
الأسعار بتتحدّث لوحدها كل يوم من مواقع المتاجر ودور النشر (ملف `.github/workflows/update-prices.yml`).

## التشغيل لأول مرة
1. **Settings → Pages**: في Source اختار `Deploy from a branch`، والفرع `main` والفولدر `/ (root)`، ودوس Save. بعد دقيقتين هيظهر رابط الموقع.
2. **Actions**: لو ظهر زرار "I understand my workflows, go ahead and enable them" دوس عليه.
3. **Actions → تحديث الأسعار → Run workflow**: أول تحديث للأسعار (بياخد من نص ساعة لكام ساعة). بعد كده بيشتغل لوحده كل يوم.

## إضافة متجر
ضيف سطر في `scraper/stores.json` (id، name، base، publishers).
