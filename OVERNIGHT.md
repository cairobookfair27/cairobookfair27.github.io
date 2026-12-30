# سجل المراجعة الليلية لسحب الأسعار

## 2026-12-30 ‏21:00 بتوقيت القاهرة
- **المشكلة:** تشغيل 18:22 UTC وقع في أول 16 ثانية (`UnboundLocalError: ThreadPoolExecutor`)، لأن سطر الـimport اتزحزح جوه `except` بتاع أسعار الصرف في commit «السحب كل ساعة».
- **الإصلاح:** رجّعت السطر لمكانه (commit 5953d8a)، وجرّبته على متجر وهمي محلي، وشغّلت تشغيل تحقق (52815480775): نجح في 14.5 دقيقة.
- **إجمالي الكتب:** 39153 (كان 36353 قبلها). الـJSON سليم وفيه `books` و`rates`.
- **المتاجر اللي فيها كتب (عدد السحب ده):** albalsam 10140، eabcbooks 7823، diwan 1339، alarabipublishing 1125، caus 1028، alkarmabooks 832، nilepublishing 805، darrawafed 717، hbkupress 688، angloegyptian 640، elainpublishinghouse 601، goodword 479، noonpublishing 453، iiph 345، ketapstore 336، qindeel 329، kalimatgroup 314، kayanpublishing 304، kotobkhan 265، elmasrypublishing 246، alfurqan 237، madaratrp 113، takweenkw 87، daralkaf 72، mahrousaeg 46، aspbooks 18، shorok 12.
- **لسه صفر والسبب:**
  - ممنوع في robots.txt (مش هنتخطاه): daralsalam، sonocairo، aucpress.
  - رافضين البرامج الآلية / HTTP 403: daralkhan، bibliomania، darathar، alminhaj، dardawen (500/403).
  - الموقع مش بيرد (ConnectionError/502/503): darkhotot، dar-layan، redseabookstores، daralhilal، darannor، darmolhimon، daralmada.
  - شهادة TLS بايظة (مش هنقفل التحقق): battana، يتخيلون (xn--pgbi0eijic).
  - مفيش sitemap ولا صفحات منتجات اتلقت (404): arab-pa، kotopia، almutawassit، jarir، adambookshop، daraladab، elrayyesbooks، almasriah، sufaraalhedaya، austinmacauley، daralsaqi، aseeralkotb، daralrafidain.
  - الصفحات اتقرت بس مفيش أسعار اتلقت: ibiidipublishing، nahdetmisr، shorouk.
- **ملاحظة:** الجدول بقى كل ساعة (الدقيقة 17) بقرار في ملاحظات المشروع؛ ماغيّرتوش. عينات `scraper/debug/` بقت مش في الريبو (gitignore) فمكنش فيه عينات أبص عليها.
