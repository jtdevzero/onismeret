/* Parliamo service worker. GENERÁLT FÁJL (parliamo/build.py), ne szerkeszd kézzel.
   Az app váza és a tananyag telepítéskor a gyorsítótárba kerül; a hangok és képek az első használatkor
   (vagy a Beállítások „Letöltés offline használatra” gombjával). Az AI-kérések nem mennek át rajta. */
const SHELL = 'parliamo-shell-c3da3d7fa1';
/* A hang- és képgyorsítótár neve állandó; fájlonkénti ujjlenyomat dönti el, mit kell újra letölteni,
   így egy új hangcsomag miatt nem vész el a már letöltött többi. */
const MEDIA = 'parliamo-media-v2';
const MEDIA_VER = {"audio/acc-en.json":"efde90d828","audio/col-en-academic.json":"1a4a3485dd","audio/col-en-adjnoun.json":"f5ed4dc226","audio/col-en-adjprep.json":"2eacd65d19","audio/col-en-advadj.json":"31b03ceed1","audio/col-en-do.json":"9e65ef131d","audio/col-en-get.json":"3a56c8ed4a","audio/col-en-have.json":"544875db6d","audio/col-en-make.json":"b01f9a8e36","audio/col-en-speak.json":"80a67ef66c","audio/col-en-take.json":"46cc766972","audio/col-en-verbprep.json":"2ed5d163e1","audio/col-en-work.json":"e3b745095b","audio/core-en-a1-1.json":"c3f1357f70","audio/core-en-a1-2.json":"be24f05ab9","audio/core-en-a1-3.json":"c82f537de6","audio/core-en-a1-4.json":"8048fcad50","audio/core-en-a1-5.json":"59f23708df","audio/core-en-a2-1.json":"11f77f4582","audio/core-en-a2-2.json":"9f64bfaea8","audio/core-en-a2-3.json":"2d386f01e2","audio/core-en-a2-4.json":"d267cc6fe4","audio/core-en-a2-5.json":"4d0639fdbb","audio/core-en-a2-6.json":"182ae29e2e","audio/core-en-b1-1.json":"bea8983298","audio/core-en-b1-2.json":"a312b95a2e","audio/core-en-b1-3.json":"86d30d8502","audio/core-en-b1-4.json":"81f0123c81","audio/core-en-b1-5.json":"c115dc4804","audio/core-en-b1-6.json":"8b1645a747","audio/core-en-b2-1.json":"e8a697c1bf","audio/core-en-b2-2.json":"d26fc6679b","audio/core-en-b2-3.json":"b228487f95","audio/core-en-b2-4.json":"045caa6d8f","audio/core-en-b2-5.json":"0de5fa9889","audio/core-en-b2-6.json":"7ff3c1ffed","audio/core-en-b2-7.json":"619b0f9ea7","audio/core-en-c1-1.json":"a02e55cf9d","audio/core-en-c1-2.json":"b970dfab76","audio/core-en-c1-3.json":"8301fb4d35","audio/core-en-c1-4.json":"41ac6c4c58","audio/core-en-c1-5.json":"645a87f81d","audio/core-en-c1-6.json":"5896ffc05d","audio/core-en-c1-7.json":"f5210ad9ce","audio/core-en-c1-8.json":"be54d0894e","audio/core-es-a1-1.json":"c39cc61366","audio/core-es-a1-2.json":"e7e715413c","audio/core-es-a2-1.json":"03e413877b","audio/core-es-a2-2.json":"46897677b3","audio/core-es-b1-1.json":"483495bc3a","audio/core-es-b1-2.json":"d5b11ace6d","audio/core-it-a1-1.json":"e7fed43a25","audio/core-it-a1-2.json":"f92462c789","audio/core-it-a2-1.json":"cd2e0c79c1","audio/core-it-a2-2.json":"65c929b707","audio/core-it-b1-1.json":"294e484bde","audio/core-it-b1-2.json":"cf936e39a8","audio/dl-en.json":"f0d467881c","audio/en-a1.json":"82f3d3579a","audio/en-a2.json":"7ed42e6d96","audio/en-a3.json":"b91564ed7f","audio/en-a4.json":"8e3a55ee8c","audio/en-a5.json":"aba2e814d5","audio/en-a6.json":"3f378ee07f","audio/en-a7.json":"97c942a0b2","audio/en-a8.json":"5210aea677","audio/en-b1.json":"02301e15be","audio/en-b10.json":"f6372385a8","audio/en-b11.json":"1ef016dbb0","audio/en-b12.json":"72baf5e210","audio/en-b13.json":"e5cc8ea0d0","audio/en-b14.json":"49e0e5cfba","audio/en-b15.json":"a66eabc02b","audio/en-b16.json":"fd22720aeb","audio/en-b17.json":"878346af3d","audio/en-b18.json":"0970eebbf8","audio/en-b19.json":"4591579da7","audio/en-b2.json":"864ac9cb8f","audio/en-b20.json":"7aa635f0c9","audio/en-b21.json":"ff1e3e97f2","audio/en-b22.json":"376b967cfb","audio/en-b23.json":"ecdd0acb79","audio/en-b24.json":"fda925cd85","audio/en-b3.json":"fa17e485a9","audio/en-b4.json":"dec1ebbcc9","audio/en-b5.json":"23d67a7739","audio/en-b6.json":"48130ef58b","audio/en-b7.json":"5e092adc89","audio/en-b8.json":"6a08abd318","audio/en-b9.json":"27327ea941","audio/en-c1.json":"1ebfa0c933","audio/en-c10.json":"4e52588252","audio/en-c11.json":"6dfe918794","audio/en-c12.json":"96f1665a19","audio/en-c13.json":"91ee4627ad","audio/en-c14.json":"6de9366606","audio/en-c15.json":"00c3d7a47f","audio/en-c16.json":"5f19e99e17","audio/en-c17.json":"95081336fe","audio/en-c18.json":"2c9ff367ba","audio/en-c19.json":"68c510437c","audio/en-c2.json":"dd93d31cad","audio/en-c20.json":"3cdde7dc10","audio/en-c3.json":"9e663a25ff","audio/en-c4.json":"a85d090c34","audio/en-c5.json":"de149b3e1d","audio/en-c6.json":"297eff2b36","audio/en-c7.json":"7b33a038aa","audio/en-c8.json":"6fc4ddfbec","audio/en-c9.json":"2d60d0c500","audio/en-d1.json":"c96ccaf01c","audio/en-d2.json":"4856fe2a17","audio/en-d3.json":"a7960e5e71","audio/en-d4.json":"a28ab34332","audio/en-u1.json":"cd349337bf","audio/en-u10.json":"b1ea71746d","audio/en-u11.json":"fbd2f2a8a5","audio/en-u12.json":"de9ecae8b3","audio/en-u13.json":"d6213850a9","audio/en-u14.json":"ea4f6e0eab","audio/en-u15.json":"c5dc7fe25e","audio/en-u16.json":"d618bb04ff","audio/en-u17.json":"3b092795d2","audio/en-u18.json":"cae1ab2542","audio/en-u19.json":"83054192df","audio/en-u2.json":"f45e929004","audio/en-u20.json":"814434d63d","audio/en-u21.json":"0eda093332","audio/en-u22.json":"293aebdb50","audio/en-u23.json":"4c897240b5","audio/en-u24.json":"ec84553520","audio/en-u25.json":"ebee8a27a5","audio/en-u26.json":"92595b6db9","audio/en-u27.json":"325f5e50bf","audio/en-u28.json":"772f2d9fa3","audio/en-u29.json":"df0b6bc41c","audio/en-u3.json":"f6d96a5e4c","audio/en-u30.json":"f06313b62e","audio/en-u31.json":"120346d64b","audio/en-u32.json":"f84715b558","audio/en-u33.json":"674ee45ccc","audio/en-u34.json":"22df06fd78","audio/en-u35.json":"d45ef3a390","audio/en-u36.json":"4adc7281f3","audio/en-u37.json":"a7a098216f","audio/en-u38.json":"ae1805f4a2","audio/en-u39.json":"a9cd1bbbd7","audio/en-u4.json":"0c446cca90","audio/en-u40.json":"8b52ee942e","audio/en-u5.json":"9c43268dfe","audio/en-u6.json":"5115e45995","audio/en-u7.json":"e3c369d222","audio/en-u8.json":"03918539d4","audio/en-u9.json":"f667a0f454","audio/es-u1.json":"b2dfa7b85b","audio/es-u10.json":"190a3e80c5","audio/es-u11.json":"0b599722e2","audio/es-u12.json":"5931c951ef","audio/es-u13.json":"515d7c954c","audio/es-u14.json":"49d25ac167","audio/es-u15.json":"31438ebfe4","audio/es-u16.json":"1e0ebee703","audio/es-u17.json":"60b0c277c7","audio/es-u18.json":"32a879a373","audio/es-u2.json":"214c746470","audio/es-u3.json":"a29cccbbd7","audio/es-u4.json":"9091e45f8d","audio/es-u5.json":"fc29fb6eb6","audio/es-u6.json":"a16daa6c6b","audio/es-u7.json":"e4019abc50","audio/es-u8.json":"0eb090f007","audio/es-u9.json":"f59546a111","audio/mock-en-b2-2.json":"22c5e5cc1a","audio/mock-en-b2-3.json":"5af014d39e","audio/mock-en-b2.json":"4bdba13a0e","audio/mock-en-biz.json":"b808dffdd4","audio/mock-en-c1-2.json":"f73b31e306","audio/mock-en-c1-3.json":"f297ed12d8","audio/mock-en-c1.json":"090efbe6c8","audio/mock-en-ecl-c1.json":"e4fb3e385f","audio/mock-en-euro-c1.json":"88092c725d","audio/mock-es-dele-b1.json":"8e30f39c16","audio/mock-it-celi2.json":"5fc7063f2f","audio/pk-en-airport.json":"3b4b0abe1f","audio/pk-en-doctor.json":"8760efa9d6","audio/pk-en-erp.json":"9eeab21bc8","audio/pk-en-feelings.json":"6775eeaace","audio/pk-en-finance.json":"43ac7f5b5f","audio/pk-en-flat.json":"5b47472fe6","audio/pk-en-hotel.json":"d0c999b903","audio/pk-en-hr.json":"7c6173d527","audio/pk-en-interview.json":"81f65daaa7","audio/pk-en-it.json":"cb4df9a2da","audio/pk-en-legal.json":"9661d5f7c9","audio/pk-en-logistics.json":"5b7fe23ce6","audio/pk-en-meeting.json":"af8507526e","audio/pk-en-money.json":"01d0b45aac","audio/pk-en-office.json":"c5aca87b34","audio/pk-en-phone.json":"a3a4a8ec6f","audio/pk-en-restaurant.json":"1e80e09abb","audio/pk-en-sales.json":"e6ce7bd0a1","audio/pk-en-shopping.json":"695b27bff7","audio/pk-en-sport.json":"1683881ee2","audio/pk-en-weather.json":"253a552b15","audio/pk-es-city.json":"204d289073","audio/pk-es-doctor.json":"0130ae69ee","audio/pk-es-feelings.json":"17e078ac62","audio/pk-es-home.json":"69ccfb04a0","audio/pk-es-restaurant.json":"53d46b90ab","audio/pk-es-shopping.json":"e3438a01e3","audio/pk-es-travel.json":"45ca60f2af","audio/pk-es-work.json":"734c48103d","audio/pk-it-city.json":"c02b02737e","audio/pk-it-doctor.json":"24972c1429","audio/pk-it-feelings.json":"b35e01ea3d","audio/pk-it-home.json":"07ddb109c6","audio/pk-it-restaurant.json":"39ba7869a0","audio/pk-it-shopping.json":"59a4bf4346","audio/pk-it-travel.json":"d08bdb7e92","audio/pk-it-work.json":"bab966d96b","audio/pod-en-p1.json":"23f873ff7a","audio/pod-en-p10.json":"c14beb7744","audio/pod-en-p11.json":"059957f19f","audio/pod-en-p12.json":"57d04f10e5","audio/pod-en-p13.json":"764f938b1e","audio/pod-en-p14.json":"74c94a18a8","audio/pod-en-p15.json":"6bc5095678","audio/pod-en-p16.json":"6ad954e909","audio/pod-en-p17.json":"fde0b4f376","audio/pod-en-p18.json":"e1a58e95d2","audio/pod-en-p19.json":"edf214fe82","audio/pod-en-p2.json":"874028de3e","audio/pod-en-p20.json":"6e77ef6394","audio/pod-en-p21.json":"ba5db0e662","audio/pod-en-p22.json":"476c348c95","audio/pod-en-p23.json":"b4cbc3a7bf","audio/pod-en-p24.json":"90ead86726","audio/pod-en-p25.json":"43c6b62bf7","audio/pod-en-p26.json":"7dcecdda89","audio/pod-en-p27.json":"78d1dd5633","audio/pod-en-p28.json":"287cbaddca","audio/pod-en-p29.json":"cedadf8260","audio/pod-en-p3.json":"63cc46ebb3","audio/pod-en-p30.json":"b1f9cd0ff9","audio/pod-en-p31.json":"fd2ecda79d","audio/pod-en-p32.json":"93244f499c","audio/pod-en-p33.json":"aad528b541","audio/pod-en-p4.json":"c3fa5f4bab","audio/pod-en-p5.json":"55ca368490","audio/pod-en-p6.json":"ce131dcc7e","audio/pod-en-p7.json":"bea334030e","audio/pod-en-p8.json":"2050081165","audio/pod-en-p9.json":"3a1e2a4322","audio/pod-es-p1.json":"63919ba247","audio/pod-es-p2.json":"55e9c658cd","audio/pod-es-p3.json":"dc5f5bee3a","audio/pod-es-p4.json":"118b7eaa8a","audio/pod-it-p1.json":"5050602b9b","audio/pod-it-p2.json":"f211194eea","audio/pod-it-p3.json":"3954393e8c","audio/pod-it-p4.json":"ee256ab868","audio/pron-en.json":"774624261e","audio/pron-es.json":"01237a42ff","audio/pron-it.json":"f2b68cdb39","audio/ser-en-s1.json":"8e316f3867","audio/ser-en-s2.json":"8f654a0858","audio/ser-en-s3.json":"6da9dd74bd","audio/ser-en-s4.json":"7c2f1330e0","audio/ser-es-s1.json":"39562e4374","audio/ser-it-s1.json":"25c77a6cf0","audio/st-en-s1.json":"76dbcfaa08","audio/st-en-s2.json":"93a3b6cf8f","audio/st-en-s3.json":"c0b26c338d","audio/st-en-s4.json":"558a1e640c","audio/st-en-s5.json":"ba0441b6b3","audio/st-en-s6.json":"8df860527e","audio/st-en-s7.json":"33fa6fb2e7","audio/st-en-s8.json":"469ff6a6a5","audio/st-es-s1.json":"1ecdef3ba8","audio/st-es-s2.json":"cac01a5612","audio/st-es-s3.json":"c1c2b4e58c","audio/st-es-s4.json":"13632b1acc","audio/st-s1.json":"6cbadd98ba","audio/st-s2.json":"c808c356a8","audio/st-s3.json":"4db517d519","audio/st-s4.json":"45fb199811","audio/st-s5.json":"41a241e81c","audio/st-s6.json":"0c977a73c8","audio/st-s7.json":"1095827dc9","audio/st-s8.json":"9e9fd4e477","audio/st-s9.json":"29a4ecfe63","audio/u1.json":"d92df042ff","audio/u10.json":"4ef8f84cfd","audio/u11.json":"2306d40d6a","audio/u12.json":"2458fe0332","audio/u13.json":"e6a725a475","audio/u14.json":"627519ac3b","audio/u15.json":"68993b0981","audio/u16.json":"7e19c6b5a6","audio/u17.json":"d65d97d853","audio/u18.json":"f8744fdf5c","audio/u19.json":"d07f1a98bf","audio/u2.json":"fb595b0c51","audio/u20.json":"9b71c1bb1a","audio/u21.json":"967551f22b","audio/u22.json":"ad2ebfd554","audio/u23.json":"bbdb309d68","audio/u24.json":"53e7e1f13b","audio/u25.json":"4b6308897a","audio/u26.json":"38a58fcf1e","audio/u27.json":"1b29ef15ce","audio/u28.json":"57dc7ceb3b","audio/u29.json":"20ca61adb7","audio/u3.json":"ceb201552a","audio/u30.json":"9c469c0ded","audio/u4.json":"62795e9168","audio/u5.json":"a17b48258f","audio/u6.json":"c7ac681150","audio/u7.json":"39deca1072","audio/u8.json":"9d8a15bfc4","audio/u9.json":"6e54628f33","audio/vb-andare.json":"bfda13af18","audio/vb-avere.json":"15ea853960","audio/vb-capire.json":"0905328c23","audio/vb-cercare.json":"a1bb12443e","audio/vb-dare.json":"cdf1292283","audio/vb-dire.json":"4f30bda2a1","audio/vb-dormire.json":"0bdc34aba8","audio/vb-dovere.json":"bf13a15d6f","audio/vb-en.json":"6613cd0eae","audio/vb-es-beber.json":"26a6f6d0d2","audio/vb-es-comer.json":"7fa2f3dff9","audio/vb-es-dar.json":"8ff7567a9f","audio/vb-es-decir.json":"e31d7452a6","audio/vb-es-dormir.json":"bcad70a49d","audio/vb-es-escribir.json":"fb1b11aae1","audio/vb-es-estar.json":"bb14bf15c7","audio/vb-es-estudiar.json":"ed339d3932","audio/vb-es-hablar.json":"26c53d78e8","audio/vb-es-hacer.json":"1e2f63b023","audio/vb-es-ir.json":"d1bac24d03","audio/vb-es-jugar.json":"091bd99dcb","audio/vb-es-pedir.json":"a8e9ec20f3","audio/vb-es-poder.json":"aa53c3538a","audio/vb-es-poner.json":"a1e9dc0bad","audio/vb-es-querer.json":"c09d72ffa3","audio/vb-es-saber.json":"4f382f4a42","audio/vb-es-salir.json":"167177f6cd","audio/vb-es-ser.json":"8470e1b288","audio/vb-es-tener.json":"5510aae6ce","audio/vb-es-trabajar.json":"565fb15808","audio/vb-es-venir.json":"d85c1c6031","audio/vb-es-ver.json":"43e9ca06f1","audio/vb-es-vivir.json":"19142625b6","audio/vb-es-volver.json":"3bc2249270","audio/vb-essere.json":"ce12f5627c","audio/vb-fare.json":"5704497672","audio/vb-finire.json":"fc2713e528","audio/vb-lavorare.json":"596690b961","audio/vb-leggere.json":"2fb36ea90d","audio/vb-mangiare.json":"823f6dfcee","audio/vb-parlare.json":"e20a40f3f5","audio/vb-partire.json":"f9964a2295","audio/vb-potere.json":"e33c3c73f1","audio/vb-prendere.json":"fa8b5b13c1","audio/vb-sapere.json":"1eeea9d0bc","audio/vb-scrivere.json":"d24aab93b2","audio/vb-stare.json":"b3b8e49e0a","audio/vb-uscire.json":"b551457e99","audio/vb-vedere.json":"ec2f0f1822","audio/vb-venire.json":"cfefdeac41","audio/vb-volere.json":"62cc57da87","img/en-a1.webp":"d6a124e227","img/en-a2.webp":"1447667e1e","img/en-a3.webp":"42dcf70c71","img/en-a4.webp":"a288738075","img/en-a5.webp":"f531e164bc","img/en-a6.webp":"1551d7c39b","img/en-a7.webp":"dfabd6a8a1","img/en-a8.webp":"18a18178d1","img/en-b1.webp":"fead661fd3","img/en-b10.webp":"ffea12a8d6","img/en-b13.webp":"cbc5a07a63","img/en-b14.webp":"e070b18b16","img/en-b16.webp":"f8dac5afdf","img/en-b2.webp":"0f981fab1b","img/en-b22.webp":"11fde69456","img/en-b3.webp":"6e3fcd5c36","img/en-b4.webp":"8924d83de9","img/en-b5.webp":"13f638a9cd","img/en-b6.webp":"b5cc7246fd","img/en-b7.webp":"f1858e16b1","img/en-b8.webp":"709f2acbc3","img/en-b9.webp":"bdc7fdb65a","img/en-c1.webp":"663bc3a2c3","img/en-c2.webp":"726ff20ab6","img/en-c3.webp":"cddb7fd451","img/en-c4.webp":"a05cc4e4a4","img/en-c5.webp":"1a71ee9b81","img/en-c6.webp":"d220df13fb","img/en-c7.webp":"cdbc56047b","img/en-c8.webp":"893501b32f","img/en-u1.webp":"eb34cad9a4","img/en-u10.webp":"9ead3fd168","img/en-u11.webp":"43a1582304","img/en-u12.webp":"3eae9c7e29","img/en-u13.webp":"cf541ee048","img/en-u14.webp":"6b5528d715","img/en-u15.webp":"0d3fd61b22","img/en-u16.webp":"049122b273","img/en-u17.webp":"b9b5a69465","img/en-u18.webp":"e449768817","img/en-u19.webp":"30f54c231d","img/en-u2.webp":"6ad0c300de","img/en-u20.webp":"654365fdac","img/en-u21.webp":"10c10c6f22","img/en-u22.webp":"e8c2e367a4","img/en-u23.webp":"0c74ec975c","img/en-u24.webp":"761512bc89","img/en-u25.webp":"697056084d","img/en-u26.webp":"32408778b0","img/en-u27.webp":"fa729fe516","img/en-u28.webp":"48e3656401","img/en-u29.webp":"a2d1a8dc3c","img/en-u3.webp":"3f5e697660","img/en-u30.webp":"d36f5f37b4","img/en-u31.webp":"45257368ba","img/en-u32.webp":"99950bf38b","img/en-u33.webp":"a1853bf5c8","img/en-u34.webp":"d85f92138f","img/en-u35.webp":"494e8971fd","img/en-u36.webp":"6dd5be03d0","img/en-u37.webp":"0ae6deb8a6","img/en-u38.webp":"3e9f7e56b6","img/en-u39.webp":"92022e9881","img/en-u4.webp":"ca686be9b2","img/en-u40.webp":"ccf6898a6a","img/en-u5.webp":"987a70785d","img/en-u6.webp":"94a080b312","img/en-u7.webp":"71d7d43d51","img/en-u8.webp":"e0b2253af5","img/en-u9.webp":"e7fb3bf367","img/es-u1.webp":"59b6e8ef22","img/es-u10.webp":"74cc77c4fa","img/es-u11.webp":"2290235e22","img/es-u12.webp":"7d39180ed0","img/es-u13.webp":"0b56d76b59","img/es-u14.webp":"080d12bfba","img/es-u15.webp":"1e0ec50ace","img/es-u16.webp":"5a59b61cc0","img/es-u17.webp":"5a260787e3","img/es-u18.webp":"d908bb6f9b","img/es-u2.webp":"f4e5b2a96a","img/es-u3.webp":"0e927bfa88","img/es-u4.webp":"64364541ca","img/es-u5.webp":"768dc598e2","img/es-u6.webp":"3e33de493f","img/es-u7.webp":"e268abd734","img/es-u8.webp":"2f7fe1d0bc","img/es-u9.webp":"93283d023e","img/hero-en.webp":"afe64f5726","img/hero-es.webp":"5b29bffb09","img/hero.webp":"72b8270b59","img/pod-en-p1.webp":"1866909ec5","img/pod-en-p10.webp":"117ad1cabf","img/pod-en-p11.webp":"08fc6c110a","img/pod-en-p12.webp":"de717996c1","img/pod-en-p13.webp":"f5fa074e17","img/pod-en-p14.webp":"48684c3285","img/pod-en-p15.webp":"6f27dafb10","img/pod-en-p16.webp":"22b66ccc6d","img/pod-en-p17.webp":"dfccae7210","img/pod-en-p18.webp":"97b1cb07fe","img/pod-en-p19.webp":"d33ec27c8c","img/pod-en-p2.webp":"e99dc313bb","img/pod-en-p20.webp":"2858f31f8a","img/pod-en-p21.webp":"25310daaee","img/pod-en-p22.webp":"790349f898","img/pod-en-p23.webp":"5ccadfdd14","img/pod-en-p24.webp":"cacbbfbb40","img/pod-en-p25.webp":"e97933d3c0","img/pod-en-p26.webp":"d671e22e64","img/pod-en-p27.webp":"e7a1af6727","img/pod-en-p28.webp":"5a481738e3","img/pod-en-p29.webp":"51812c9a20","img/pod-en-p3.webp":"dd2dc0d66c","img/pod-en-p30.webp":"5adbc2c084","img/pod-en-p31.webp":"7db4343363","img/pod-en-p32.webp":"0f3019244f","img/pod-en-p33.webp":"1ec3e48e5a","img/pod-en-p4.webp":"7cd402058f","img/pod-en-p5.webp":"96e88291ff","img/pod-en-p6.webp":"a98cf2f003","img/pod-en-p7.webp":"f93bd1c7a3","img/pod-en-p8.webp":"6d4e879201","img/pod-en-p9.webp":"b4da5e8381","img/pod-es-p1.webp":"c067a3b322","img/pod-es-p2.webp":"87777a8515","img/pod-es-p3.webp":"9f7e515aa5","img/pod-es-p4.webp":"522406bae9","img/pod-it-p1.webp":"b3db3fc26b","img/pod-it-p2.webp":"00e5e81a11","img/pod-it-p3.webp":"064bd764c5","img/pod-it-p4.webp":"a403e45fdf","img/sc-amici.webp":"d37e1be310","img/sc-bar.webp":"116bf65b1d","img/sc-farm.webp":"dfa7cd9635","img/sc-hotel.webp":"05cb890417","img/sc-libero.webp":"124bcbccb2","img/sc-rist.webp":"76d4bf07ee","img/sc-treno.webp":"791257b609","img/sp-c-city-a.webp":"8e0fcbb227","img/sp-c-city-b.webp":"cad8786700","img/sp-c-health-a.webp":"7dda40265b","img/sp-c-health-b.webp":"aabe07cbca","img/sp-c-holiday-a.webp":"58d0287966","img/sp-c-holiday-b.webp":"35265f3df7","img/sp-c-learn-a.webp":"51b515b4a2","img/sp-c-learn-b.webp":"b2a8c6e2c8","img/sp-c-tech-a.webp":"5c8d3a59c8","img/sp-c-tech-b.webp":"01e73a146f","img/sp-c-work-a.webp":"d135e10787","img/sp-c-work-b.webp":"4cc755b76c","img/story-s3-scenes.webp":"26b512dfb7","img/teacher.webp":"697f656c22","img/u1.webp":"7a829fd707","img/u10.webp":"de58a41262","img/u11.webp":"ad5d62b383","img/u12.webp":"79057d8288","img/u13.webp":"6d754643a0","img/u14.webp":"453f4a154c","img/u15.webp":"783779229e","img/u16.webp":"17d6b1c3ad","img/u17.webp":"f622e0d554","img/u18.webp":"1686a40460","img/u19.webp":"40188bc215","img/u2.webp":"fa64d8a3eb","img/u20.webp":"dcd1bb4db6","img/u21.webp":"f2cc9858ed","img/u22.webp":"5917e4847b","img/u23.webp":"75df1de970","img/u24.webp":"09f8f55f05","img/u25.webp":"0600af3dce","img/u26.webp":"160b957eda","img/u27.webp":"a3ebca8034","img/u28.webp":"33b6130306","img/u29.webp":"a20a654b9e","img/u3.webp":"19794a18f7","img/u30.webp":"9469860959","img/u4.webp":"f8fe414a1d","img/u5.webp":"f471f5def6","img/u6.webp":"36936b59c2","img/u7.webp":"5fa6cd182b","img/u8.webp":"81f7c51fcc","img/u9.webp":"f950d38414","img/world-en.webp":"612987420b","img/world-es.webp":"923551dd45","img/world-it.webp":"c408c89d14"};
const VER_KEY = '__media-versions';
function pruneMedia() {
  return caches.open(MEDIA).then(c => c.match(VER_KEY).then(r => (r ? r.json() : {})).catch(() => ({})).then(old =>
    c.keys().then(keys => Promise.all(keys.map(req => {
      const rel = req.url.slice(self.registration.scope.length).split('?')[0];
      if (rel === VER_KEY) return null;
      return old[rel] && old[rel] === MEDIA_VER[rel] ? null : c.delete(req);
    }))).then(() => c.put(VER_KEY, new Response(JSON.stringify(MEDIA_VER), { headers: { 'Content-Type': 'application/json' } })))));
}
const PRECACHE = [
"./",
"index.html",
"manifest.webmanifest",
"fonts/fonts.css",
"fonts/atkinson-hyperlegible-latin-400-normal.woff2",
"fonts/atkinson-hyperlegible-latin-700-normal.woff2",
"fonts/atkinson-hyperlegible-latin-ext-400-normal.woff2",
"fonts/atkinson-hyperlegible-latin-ext-700-normal.woff2",
"fonts/figtree-latin-ext.woff2",
"fonts/figtree-latin.woff2",
"fonts/young-serif-latin-ext.woff2",
"fonts/young-serif-latin.woff2",
"icons/apple-touch-icon.png",
"icons/icon-192.png",
"icons/icon-512.png",
"icons/icon-maskable-512.png",
"data/accents-en.json",
"data/colloc-en.json",
"data/core-en.json",
"data/core-es.json",
"data/core-it.json",
"data/drills-en.json",
"data/drills-es.json",
"data/drills-it.json",
"data/en.json",
"data/es.json",
"data/exam-en.json",
"data/exam-es.json",
"data/exam-it.json",
"data/grammar-en.json",
"data/grammar-es.json",
"data/grammar-it.json",
"data/it.json",
"data/mock-en.json",
"data/mock-es.json",
"data/mock-it.json",
"data/offline-en.json",
"data/packs-en.json",
"data/packs-es.json",
"data/packs-it.json",
"data/podcasts-en.json",
"data/podcasts-es.json",
"data/podcasts-it.json",
"data/pron-en.json",
"data/pron-es.json",
"data/pron-it.json",
"data/serials-en.json",
"data/serials-es.json",
"data/serials-it.json",
"data/speaking-en.json",
"data/stories-en.json",
"data/stories-es.json",
"data/stories-it.json",
"data/verbs-en.json",
"data/verbs-es.json",
"data/verbs-it.json",
"data/vocabtest-en.json",
"data/writing-en.json",
"img/hero.webp",
"img/hero-en.webp",
"img/world-en.webp",
"img/world-it.webp",
"img/world-es.webp"
];
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'parliamo-offline-manifest' && e.ports && e.ports[0]) {
    e.ports[0].postMessage({ type: 'parliamo-offline-manifest', shell: SHELL, media: MEDIA, precache: PRECACHE });
  }
});
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('parliamo-') && k !== SHELL && k !== MEDIA).map(k => caches.delete(k))))
    .then(pruneMedia).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const media = /\/(audio|img)\//.test(url.pathname);
  if (media) {
    /* hang és kép: gyorsítótár először, különben hálózat és mentés */
    e.respondWith(caches.open(MEDIA).then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }))));
    return;
  }
  /* oldal, tananyag, betűk: hálózat először (friss tartalom), net nélkül a mentett változat */
  e.respondWith(fetch(req).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(SHELL).then(c => c.put(req, cp)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined))));
});
/* napi emlékeztető (a saját szerver küldi, lásd worker/) */
self.addEventListener('push', e => {
  let m = { title: 'Parliamo', body: 'A napi köröd vár.', url: './#ma' };
  try { m = Object.assign(m, e.data ? e.data.json() : {}); } catch (err) {}
  e.waitUntil(self.registration.showNotification(m.title, { body: m.body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'parliamo-daily', data: { url: m.url } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) if (w.url.startsWith(self.registration.scope)) return w.focus().then(c => (c || w).navigate ? (c || w).navigate(url) : c).catch(() => w.focus());
    return clients.openWindow(url);
  }));
});
