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

## 2026-12-30 ‏23:50 بتوقيت القاهرة
- **آخر تشغيل:** 52844093962 (بدأ 21:31 UTC، السحب خلص في ~14 دقيقة بنجاح).
- **إجمالي الكتب:** 52394 (كان 44231 في السحب اللي قبله). الـJSON سليم وفيه `books` و`rates`.
- **المتاجر اللي فيها كتب:** albalsam 14870، eabcbooks 8600، مكتبة البحر الأحمر (id `new`) 7909 ← اشتغلت أخيرًا بـWooCommerce، almasriah 4016، diwan 2122، alkarmabooks 1668، nilepublishing 1604، angloegyptian 1450، caus 1194، alarabipublishing 1125، kalimatgroup 717، darrawafed 717، hbkupress 689، shorouk 681، goodword 664، elainpublishinghouse 601، noonpublishing 453، qindeel 366، iiph 345، ketapstore 336، tabsier 321، kayanpublishing 315، kotobkhan 301، alfurqan 251، elmasrypublishing 247، takweenkw 239، alkanzy 192 (جديد)، madaratrp 113، nahdetmisr 81، daralkaf 72، mahrousaeg 46، daralsaqi 41، aspbooks 18، sufaraalhedaya 18، shorok 12.
- **لسه صفر والسبب:**
  - ممنوع في robots.txt: aucpress، sonocairo، daralsalam.
  - رافضين البرامج الآلية (403): ebdaa، daralkhan، bibliomania، dardawen، darathar، alminhaj.
  - الموقع مش بيرد / بيرجع 5xx: darkhotot، dar-layan، darannor (الدومين مش بيتحل DNS)، daralhilal، daralmada (503)، darmolhimon (502، وقبلها 202).
  - شهادة TLS بايظة (مش هنقفل التحقق): battana، يتخيلون.
  - مفيش sitemap ولا صفحات كتب (404): arab-pa، kotopia، elrayyesbooks، daraladab، almutawassit، adambookshop، jarir، austinmacauley، aseer (محمي أصلاً ومش بنسحب منه)، daralrafidain.
  - صفحات اتقرت ومالقيناش روابط/أسعار: ibiidipublishing، seraj.
- **اللي صلّحته (commit 9796be0):** السحب بقى يتعرّف على صفحات منتجات Wix (`/product-page/...`)، وزوّدت سطر «تشخيص» في السجل لما الـsitemap يتقري ومايطلعش روابط كتب (عدد الروابط وأمثلة منها)، علشان التشغيلة الجاية توضح ليه ibiidi وseraj وغيرهم صفر. اتجرب على متجرين وهميين محليًا. هيبان أثره من التشغيلة الجاية.
- **ملاحظة:** من هنا مقدرش أفتح مواقع المتاجر نفسها (الشبكة مقفولة)، فالتشخيص بيعتمد على سجل الـActions.

## 2026-12-31 ‏02:30 بتوقيت القاهرة
- **إجمالي الكتب:** 75638 (كانت 52394 الساعة 23:50). آخر تشغيل 52868140367، والـJSON سليم وفيه `books` و`rates`.
- **متاجر قاعة 1 و2 اللي عمر بعتها واشتغلت:** abcacademic 7401، diamondpub 4439، daralfarouk 3174، rewayatmasreya 1271، adabbook 709 (لسه بيكمّل)، ebdaa (ibda3eg) 668، easyt 656، darelrawy 535، faslapub 490، baytelhekma 442، afaq 439، altadwen 375، tashkeel 346، elrasm 339، dreambook 330، thebookhome 262 (بالدولار)، deerbooks 246، darak 149، ibiidipublishing (ibiidico) 91، darmasar 35، darelahram 16، alamalkotob 12، daralwalid 7.
- **لسه صفر:** sefsafa (ممنوع في robots.txt)، yasminpub (403)، almasryalloloum (410/500)، daralsalam (robots.txt)، daralkhan وbibliomania (403)، aucpress (robots.txt)، darmolhimon (502). norelelm والربيع: الصفحات بتتقري بس مالقيناش سعر لكتاب متوفر في أول 30 صفحة. كتوبيا: اتظبطت تقرا صفحات `/s/kotopia/product/` بس، وهتترجع بعد راحة الـ6 ساعات.
- **اللي اتصلح:**
  - آخر حل في صفحة الكتاب: أول سعر مكتوب بعملة بعد الـh1 (والمشطوب = القديم)، ومايتاخدش لو الصفحة بتقول «غير متوفر». ولو أغلب الأسعار دي في متجر طلعت نفس الرقم بنشيلها (حصل مع أوستن ماكولي: 834 كتاب بسعر 5 غلط، واتمسحوا).
  - خيارات جديدة في `stores.json`: `link_rx` (شكل رابط الكتاب)، `follow_rx` (صفحات أقسام نمشي فيها)، `reset` (مسح كتب المتجر القديمة مرة واحدة)، `force_currency` (عملة المتجر ثابتة).
  - تصليح كشف عملة `L.E` (كان بيلقط «SALE» كجنيه).

## 2026-12-31 ‏02:55 بتوقيت القاهرة
- **آخر تشغيل خلص:** 52868140367 (بدأ 00:10 UTC، نجح في 39 دقيقة). فيه تشغيل يدوي جديد شغال دلوقتي (52873650660) بدأ قبل إصلاحي.
- **إجمالي الكتب:** 75638 (كانت 76484 في التحديث اللي قبله؛ النقص ده هو كتب أوستن ماكولي الـ834 اللي سعرها كله 5 واتشالت قصد). الـJSON سليم وفيه `books` و`rates`.
- **المتاجر اللي فيها كتب:** albalsam 14870، eabcbooks 8600، مكتبة البحر الأحمر (`new`) 7909، abcacademic 7401، diamondpub 4439، almasriah 4016، daralfarouk 3174، diwan 2122، alkarmabooks 1668، nilepublishing 1604، angloegyptian 1450، rewayatmasreya 1271، caus 1194، alarabipublishing 1125، kalimatgroup 717، darrawafed 717، adabbook 709، shorouk 701 (قديمة محفوظة)، hbkupress 689، ebdaa 668، goodword 664، easyt 656، elainpublishinghouse 601، darelrawy 535، faslapub 490، noonpublishing 453، baytelhekma 442، afaq 439، altadwen 375، alrewaq 372، rushd 370، qindeel 366، tashkeel 346، iiph 345، elrasm 339، ketapstore 336، dreambook 330، tabsier 321، kayanpublishing 315، kotobkhan 301، thebookhome 262، alfurqan 251، elmasrypublishing 247، deerbooks 246، takweenkw 239، alkanzy 192، darak 149، madaratrp 113، ibiidipublishing 91، nahdetmisr 81، daralkaf 72، mahrousaeg 46، daralsaqi 41، albayanph 36، darmasar 35، aspbooks 18، sufaraalhedaya 18، darelahram 16، shorok 12، alamalkotob 12، daralhadarah 11، daralwalid 7، infinityknowledge 2، wahetalkotob 1.
- **لسه صفر والسبب:**
  - ممنوع في robots.txt: darmolhimon (جديد، كان 502)، sonocairo، daralsalam، aucpress، sefsafa.
  - رافضين البرامج الآلية (403): bibliomania، daralkhan، yasminpub، dardawen، alminhaj، darathar، ataat.
  - الدومين مش بيتحل / مش بيرد: daralhilal، dar-layan، darkhotot، darannor؛ daralmada (503)، almasryalloloum (410/500).
  - شهادة TLS بايظة (مش هنقفل التحقق): battana، يتخيلون.
  - مفيش sitemap/صفحات (404): arab-pa، samapub، elrayyesbooks، daraladab، almutawassit، adambookshop، aseer، daralrafidain، jarir (الـsitemap فيه 20 رابط مش كتب).
  - صفحات اتقرت ومالقيناش سعر: shorouk (5504 رابط)، alrabie، norelelm؛ seraj الـsitemap بايظ.
  - austinmacauley وkotopia: اتسحبوا بس اتشالوا لأن السعر كله نفس الرقم (فلتر الأسعار الغلط شغال).
- **اللي صلّحته (commit c73004b):** الشروق نزلت لـ0 جديد في التشغيلة دي بعد commit 0d8a3e7 اللي بيشيل الكتاب لو «غير متوفر» في أول 150 نص بعد العنوان — وده بيلقط كتب مقترحة أو فروع تحت الصفحة. خليت الفحص يبص من العنوان لحد السعر و12 نص بعده بس. اتجرب على صفحة وهمية: «غير متوفر» بعيد → الكتاب يتاخد، جنب السعر → يتشال. هيبان أثره في تشغيلة الساعة الجاية (ممكن تفيد الربيع ونور العلم كمان).

## 2026-12-31 ‏05:47 بتوقيت القاهرة
- **آخر تشغيل خلص:** 52891978971 (بدأ 03:11 UTC، نجح في 30 دقيقة). فيه تشغيل جديد شغال (52895772038) بدأ قبل إصلاحي.
- **إجمالي الكتب:** 78422 (كانت 78399 في الـcommit اللي قبله). الـJSON سليم وفيه `books` و`rates`، واختبار البيانات عدّى.
- **المتاجر اللي فيها كتب:** albalsam 14870، eabcbooks 8600، new 7909، abcacademic 7401، diamondpub 4439، almasriah 4016، daralfarouk 3174، diwan 2122، angloegyptian 2101، alkarmabooks 1932، nilepublishing 1927، rewayatmasreya 1271، caus 1194، alarabipublishing 1125، kalimatgroup 956، austinmacauley 800 (رجعت بأسعار سليمة)، shorouk 720 (قديمة محفوظة)، darrawafed 717، adabbook 709، hbkupress 689، ebdaa 668، goodword 664، easyt 656، elainpublishinghouse 601، darelrawy 535، faslapub 490، noonpublishing 453، kotopia 447 (اشتغلت بعد ظبط `/s/kotopia/product/`)، baytelhekma 442، afaq 439، altadwen 375، alrewaq 372، rushd 370، qindeel 366، tashkeel 346، iiph 345، elrasm 339، ketapstore 336، dreambook 330، tabsier 321، kayanpublishing 315، kotobkhan 301، thebookhome 262، alfurqan 251، elmasrypublishing 247، deerbooks 246، takweenkw 243، alkanzy 192، darak 149، madaratrp 113، ibiidipublishing 91، nahdetmisr 81، daralkaf 72، daralsaqi 64، mahrousaeg 46، albayanph 36، darmasar 35، aspbooks 32، sufaraalhedaya 18، darelahram 16، shorok 12، alamalkotob 12، daralhadarah 11، daralwalid 7، infinityknowledge 2، wahetalkotob 1.
- **لسه صفر والسبب:** زي التحديث اللي فات بالظبط:
  - robots.txt: darmolhimon، sonocairo، daralsalam، aucpress، sefsafa.
  - 403: yasminpub، daralkhan، bibliomania، dardawen، darathar، alminhaj، ataat.
  - مش بيرد/DNS/5xx: dar-layan، darkhotot، darannor، daralhilal، daralmada (503)، almasryalloloum (410/500).
  - TLS بايظة: battana، يتخيلون.
  - 404 / مفيش صفحات كتب: arab-pa، samapub، elrayyesbooks، daraladab، almutawassit، adambookshop، daralrafidain، jarir، aseer (محمي ومش بنسحب منه).
  - seraj: الـsitemap بايظ (اتقرا 0).
  - shorouk (5504 رابط)، alrabie (312)، norelelm: الصفحات بتتقري بس أول 30 صفحة مفيهاش سعر حتى بعد إصلاح c73004b. مفيش عينات HTML في السجل ومقدرش أفتح المواقع من هنا، فسايبهم.
- **اللي صلّحته (commit 69bc4dd):**
  - الأنجلو: كل كتاب كان متسجل 4 مرات (`/ar` و`/en`، وكل واحدة بالدولار ومرة `?currency=egp` بالجنيه)، وكمان صفحات قوايم زي «وصلنا حديثاً» كانت داخلة ككتب. خيار جديد في `stores.json` اسمه `url_param`: بيخلّي رابط كل كتاب نسخة واحدة بالباراميتر ده، وبيشيل النسخ القديمة اللي من غيره. الأنجلو بقت `/ar/book/` بس و`currency=egp`. اتجرب على متجر وهمي محليًا (اتشال `/en` والدولار وصفحة القايمة، وفضل الجنيه). متوقع عدد الأنجلو ينزل من 2101 لحوالي 500 في التشغيلة الجاية، وده مقصود (تكرار مش نقص).
  - أوستن ماكولي: 798 كتاب كانوا متسجلين بالريال القطري مع إن المتجر إماراتي، فخليت العملة ثابتة AED (`force_currency`). هيتصلحوا لما المتجر يخلص راحته.

## 2026-12-31 ‏08:55 بتوقيت القاهرة
- **آخر تشغيل خلص:** 52914478612 (السحب بدأ 06:16 UTC وخلص في 14 دقيقة، والـjob التاني `next` مستني يشغّل اللي بعده).
- **إجمالي الكتب:** 78615 (كانت 78556 في التحديث اللي قبله). الـJSON سليم وفيه `books` و`rates`.
- **المتاجر اللي فيها كتب:** albalsam 14870، eabcbooks 8600، new 7909، abcacademic 7401، diamondpub 4439، almasriah 4016، daralfarouk 3174، diwan 2122، alkarmabooks 1932، nilepublishing 1927، adabbook 1415، rewayatmasreya 1271، caus 1194، alarabipublishing 1125، kalimatgroup 956، austinmacauley 800، rushd 795، shorouk 779 (رجعت تجيب أسعار: 217 جديدة في التشغيلة دي)، darrawafed 717، hbkupress 689، ebdaa 668، goodword 664، easyt 656 (قديمة محفوظة؛ التشغيلة دي أول 30 صفحة من غير سعر + 403 مرة)، dreambook 638، elainpublishinghouse 601، darelrawy 535، angloegyptian 522 (نزلت من 2101 زي ما كان متوقع بعد شيل التكرار)، faslapub 490، noonpublishing 453، kotopia 447، baytelhekma 442، afaq 439، altadwen 375، alrewaq 372، qindeel 366، tashkeel 346، iiph 345، elrasm 339، ketapstore 336، tabsier 321، kayanpublishing 315، kotobkhan 301، wahetalkotob 268، thebookhome 262، alfurqan 251، elmasrypublishing 247، deerbooks 246، takweenkw 243، alkanzy 192، darak 149، madaratrp 113، ibiidipublishing 91، nahdetmisr 81، daralkaf 72، daralsaqi 64، mahrousaeg 46، albayanph 36، darmasar 35، aspbooks 32، sufaraalhedaya 18، darelahram 16، shorok 12، alamalkotob 12، daralhadarah 11، infinityknowledge 9، daralwalid 7.
- **لسه صفر والسبب:**
  - robots.txt: darmolhimon، sonocairo، daralsalam، aucpress، sefsafa.
  - 403: yasminpub، daralkhan، bibliomania، dardawen، darathar، alminhaj، ataat.
  - مش بيرد/DNS/5xx: dar-layan، darkhotot، darannor، daralhilal، daralmada (503)، almasryalloloum (410/500).
  - TLS بايظة: battana، يتخيلون.
  - 404 / مفيش صفحات كتب: arab-pa، samapub، elrayyesbooks، daraladab، almutawassit، adambookshop، daralrafidain، jarir.
  - seraj: الـsitemap بايظ. alrabie وnorelelm: الصفحات بتتقري ومفيهاش سعر.
  - aseer (عصير الكتب): بقى `skip` ومابنبعتلوش طلبات خالص (كان لسه بيتسحب منه 25 صفحة كل مرة رغم الاتفاق).
  - asala (جديدة): كانت بتصرف وقتها كله في صفحات القوايم وماتوصلش لصفحات الكتب — اتصلحت (تحت).
- **اللي صلّحته (commit fdad77f):**
  - `listing_urls`: لو القوايم مفيهاش أسعار ولقينا روابط كتب، بنقف عند نص وقت المتجر ونسيب الباقي لصفحات الكتب. اتجرب على متجر وهمي فيه 60 صفحة قوايم: قبل كده 0، بعد كده 15 كتاب في 30 ثانية.
  - سطر «شكل أول صفحة» في السجل لما متجر مايطلعش ولا سعر (حجم الصفحة، الـh1، أنواع JSON-LD، og:type، أول عملة في النص، و«غير متوفر») — عشان نشخّص الربيع ونور العلم وإيزي توتريالز من السجل من غير ما نحفظ صفحات في الريبو.
  - خيار `skip` في `stores.json`: المتجر يفضل في القايمة (عشان ربط الدار) بس من غير ولا طلب.

## 2026-12-31 ‏12:08 بتوقيت القاهرة
- **آخر تشغيل خلص:** 52940919892 (بدأ 09:36 UTC، نجح). اللي قبله 52935338368 (08:57 UTC) نجح برضه.
- **إجمالي الكتب:** 83010 (زي الـcommit اللي قبله، وكانت 82706 قبلها). الـJSON سليم وفيه `books` و`rates`.
- **المتاجر اللي فيها كتب:** albalsam 14870، eabcbooks 8600، new 7909، abcacademic 7401، diamondpub 4439، almasriah 4016، daralfarouk 3174، fikr 2592 (جديدة)، nilepublishing 2513، diwan 2122، alkarmabooks 1932، adabbook 1415، rewayatmasreya 1271، caus 1194، alarabipublishing 1125، austinmacauley 1068، kalimatgroup 956، rushd 795، shorouk 779، angloegyptian 768، darrawafed 717، asala 703 (اشتغلت بعد إصلاح fdad77f)، hbkupress 689، ebdaa 668، goodword 664، easyt 656، dreambook 638، elainpublishinghouse 601، darelrawy 535، faslapub 490، noonpublishing 453، kotopia 447، baytelhekma 442، afaq 439، altadwen 375، alrewaq 372، qindeel 366، tashkeel 346، iiph 345، elrasm 339، ketapstore 336، tabsier 321، kayanpublishing 315، kotobkhan 301، wahetalkotob 268، thebookhome 262، alfurqan 251، elmasrypublishing 247، deerbooks 246، takweenkw 243، alkanzy 192، darak 149، madaratrp 113، ibiidipublishing 91، nahdetmisr 81، daralkaf 72، daralsaqi 64، mahrousaeg 46، albayanph 36، darmasar 35، aspbooks 32، sufaraalhedaya 18، darelahram 16، shorok 12، alamalkotob 12، daralhadarah 11، infinityknowledge 9، daralwalid 7.
- **لسه صفر والسبب:**
  - robots.txt: darmolhimon، sonocairo، daralsalam، aucpress، sefsafa.
  - 403: yasminpub، daralkhan، bibliomania، dardawen، darathar، alminhaj، ataat.
  - مش بيرد/DNS/5xx: dar-layan، darkhotot، darannor، daralhilal، daralmada (503)، almasryalloloum (410/500).
  - TLS بايظة: battana، يتخيلون.
  - 404 / مفيش صفحات كتب: arab-pa، samapub، elrayyesbooks، daraladab، almutawassit، adambookshop، daralrafidain، jarir.
  - academiaint: الموقع بيرجّع صفحة «DEMO version» (659 حرف) — مفيش كتب أصلاً.
  - arabgroup: `cards_only` والقوايم مفيهاش أسعار.
  - seraj: الـsitemap بايظ. norelelm: الصفحة بتتقري ومفيهاش JSON-LD ولا سعر قريب من العنوان.
  - aseer: `skip` زي الاتفاق.
- **اللي صلّحته (commit 1da2ecd):** الربيع — سطر «شكل أول صفحة» وضّح إن الصفحة فيها JSON-LD `Book/Product` من غير `offers`، والسعر مكتوب في النص («السعر الحالي 425 ج.م.»). الكود كان بيرجع فاضي أول ما يلاقي Product في JSON-LD حتى لو مفيش سعر. دلوقتي لو JSON-LD من غير سعر بنكمّل للبدائل (og / itemprop / النص) وناخد الاسم والمؤلف من JSON-LD، ولو `OutOfStock` بنشيل الكتاب. ولو العرض جوه `workExample` بنقراه. اتجرب على صفحات وهمية (سعر في النص ← اتاخد 425 ج.م؛ «غير متوفر» جنب السعر ← اتشال؛ JSON-LD عادي بسعر ← زي ما هو). أثره هيبان في تشغيلة الساعة الجاية (الربيع 312 رابط).

## 2026-12-31 ‏14:43 بتوقيت القاهرة
- **آخر تشغيل خلص:** 52961480209 (بدأ 12:05 UTC، السحب 11 دقيقة، نجح). تشغيلة 52966543616 بدأت 12:41 UTC قبل ما أرفع التعديلات، فأثرها هيبان في اللي بعدها.
- **إجمالي الكتب:** 93848 (كانت 93052 في التشغيلة اللي قبلها). الـJSON سليم وفيه `books`.
- **المتاجر اللي فيها كتب (أكبرها):** albalsam 14870، eabcbooks 8600، new 7909، abcacademic 7401، diamondpub 4439، almasriah 4016، daralfarouk 3174، fikr 2592، nilepublishing 2513، daralmaaly 2193، diwan 2122، adabbook 2113، alkarmabooks 1932، darelollaa 1414، rewayatmasreya 1271، dreambook 1077، austinmacauley 1068 … وجديد: darannor 678 (WooCommerce)، darlayan 114، dardawen 3. إجمالي 96 متجر فيه كتب.
- **لسه صفر والسبب:**
  - robots.txt: daralsalam، aucpress، darmolhimon، sonocairo، sefsafa.
  - 403 (حماية/رفض): yasminpub، daralkhan، ahramstore، qudsbook، ataat، وبنمط 403+410: dartaybaa، zadbooks، ibnaljawzi، alminhaj، darathar.
  - مش بيرد/DNS/5xx: darkhotot، daralhilal، daralmada (503)، daralathar (410/500).
  - TLS بايظة: battana، يتخيلون.
  - 404 / مفيش صفحات كتب: arabpa، samapub، elrayyesbooks، daraladab، almutawassit، adambookshop، daralrafidain، jarir، daralyamama، afaqpub، elzahby، ithraa، fekra80، academiaint (صفحة DEMO).
  - الـsitemap بايظ ومفيش روابط: seraj، alasryaa، alshamiya (الـsitemap فيه /login و/yazilar بس).
  - alrabie وnorelelm: صفحات الكتب بتتقري ومفيهاش سعر نعرف نلقطه. arabgroup: `cards_only`. aseer: `skip` زي الاتفاق.
- **اللي صلّحته:**
  - fe2eb8c — shorouk-com (دار الشروق للنشر): كان بيحسب صفحات الأقسام `/books/category.aspx` ككتب (58 «كتاب» من غير سعر). دلوقتي بيمشي في صفحات الأقسام (`follow_rx`) وياخد `/books/view.aspx?id=` بس كروابط كتب. اتجرب على متجر وهمي (أقسام + صفحة تانية ← 5 روابط كتب صح).
  - 0ced01a — `CUR_TXT` كان `re.I` فـ«rs» في «Authors» و«Years 2020» كانت بتتحسب روبية (ده اللي كان بيبوّظ سطر تشخيص الربيع: «Home Store Categories Authors»). الرموز اللاتيني لازم تبقى كلمة لوحدها، وسطر «شكل أول صفحة» بقى يعرض أول عملة جنبها رقم. اتجرب على 17 حالة (220EGP، US$25، 40 LE، Rs. 300، 25 جنية … شغالة؛ Authors وTreasure وCaesar لأ).
- مقدرتش أفتح مواقع المتاجر من هنا (الشبكة مقفولة غير GitHub)، فالتشخيص من السجل بس.

## 2026-12-31 ‏18:05 بتوقيت القاهرة
- **آخر تشغيل خلص:** 52989654312 (بدأ 15:21 UTC، نجح). اللي قبله 52983595245 (14:40 UTC) نجح برضه.
- **إجمالي الكتب:** 95804 (كانت 95594 في الـcommit اللي قبله). الـJSON سليم وفيه `books` و`rates`.
- **المتاجر اللي فيها كتب (أكبرها):** albalsam 14870، eabcbooks 8600، new 7909، abcacademic 7401، diamondpub 4439، almasriah 4017، daralfarouk 3174، nilepublishing 2926، fikr 2592، daralmaaly 2193، diwan 2122، adabbook 2113، alkarmabooks 2086، darelollaa 1414، angloegyptian 1308، rewayatmasreya 1271، caus 1195، alarabipublishing 1125، dreambook 1077، austinmacauley 1068 … إجمالي 97 متجر فيه كتب.
- **لسه صفر والسبب:** زي البلوك اللي فات بالظبط (robots.txt: daralsalam، aucpress، darmolhimon، sonocairo، sefsafa — 403: yasminpub، daralkhan، ahramstore، qudsbook، ataat، dartaybaa، zadbooks، ibnaljawzi، alminhaj، darathar — مش بيرد/5xx: darkhotot (502)، daralhilal، daralmada، daralathar — TLS: battana، يتخيلون — 404/مفيش صفحات كتب: arabpa، samapub، elrayyesbooks، daraladab، almutawassit، adambookshop، daralrafidain، jarir، daralyamama، afaqpub، elzahby، ithraa، fekra80، academiaint — sitemap بايظ: seraj، alasryaa، alshamiya — مفيش سعر: alrabie، norelelm — arabgroup `cards_only` — aseer `skip`).
  - shorouk-com (دار الشروق للنشر): صفحات الكتب بتتقري (og:type books.book) بس مفيهاش سعر خالص — غالبًا موقع الدار مش بيبيع، والبيع من مكتبات الشروق.
- **اللي صلّحته (commit d9109b1):** مكتبات الشروق (shorouk) كانت بتطلع 0 في آخر تشغيلتين (الكتب القديمة 863 لسه محفوظة): التشغيلة كانت بتكمّل من نص القايمة ووقعت في سلسلة كتب «غير متوفر»، فكانت بتقف بعد 30 صفحة وتتقدم 30 بس كل ساعة. دلوقتي المتجر اللي ليه كتب محفوظة قبل كده مايقفش غير بعد 200 صفحة من غير سعر (المتاجر الجديدة لسه 30). اتجرب على متجر وهمي (40 كتاب مش متوفر وبعدهم 20 بسعر): الجديد ← 0 ووقف عند 30، المعروف ← 20 كتاب.

## 2026-12-31 ‏20:40 بتوقيت القاهرة — الخلاصة النهائية (المهلة خلصت 17:00 UTC)
- **آخر تشغيل خلص:** 53013098347 (بدأ 18:00 UTC، نجح، 39 دقيقة). تشغيلة 53018787852 لسه شغالة وقت الكتابة.
- **إجمالي الكتب:** 97242 (كانت 96630 من 3 commits). الـJSON سليم وفيه `books` و`rates`.
- **أكبر المتاجر:** albalsam 14870، eabcbooks 8600، new 7909، abcacademic 7401، diamondpub 4440، almasriah 4017، daralfarouk 3174، nilepublishing 2926، fikr 2592، adabbook 2222، daralmaaly 2193، diwan 2122، alkarmabooks 2086، dreambook 1686، darelollaa 1414، angloegyptian 1308، rewayatmasreya 1271، caus 1195، alarabipublishing 1125، austinmacauley 1068. عدد قيم `s` المختلفة في الملف: 91.
- **لسه صفر:** نفس القايمة اللي في بلوك 18:05 (robots.txt، 403، مواقع مش بترد، TLS بايظة، 404/مفيش صفحات كتب، sitemap بايظ، مفيش سعر، arabgroup `cards_only`، aseer `skip`) — دي مواقع رافضة البوتات أو مش بتبيع أونلاين، ومفيش حاجة تتعمل فيها من غير ما نكسر القواعد.
- **اللي اتعمل في التشغيلة دي:** ولا تعديل في الكود — المهلة خلصت، فده آخر بلوك وحلقة المراجعة وقفت.
