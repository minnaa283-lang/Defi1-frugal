/* =========================================================
   kb.js — Base de connaissances embarquée (FR / EN / AR)
   Contient : STOP_WORDS, SYNONYMS, INTENTS, KB_DATA, I18N
   Les clés de SYNONYMS peuvent être écrites avec ou sans accents :
   app.js les normalise au chargement.
   ========================================================= */

const STOP_WORDS = [
  // FR
  "le","la","les","l","de","des","du","d","un","une","et","est","en","pour","que","qui","quoi","dans","sur","mon","ma","mes","ton","ta","tes",
  "comment","quel","quelle","quels","quelles","je","j","suis","ai","au","aux","sont","avec","sans","veux","voudrais","souhaite","peux","peut",
  "cette","ce","ces","il","elle","ils","nous","vous","tu","moi","toi","me","te","se","ne","pas","plus","tres","bien","aussi","ou","ca","va","y","a",
  "ya","svp","stp","s","il","faut","faire","fait","est-ce","est","ce","qu","c","n","m","t","se","sa","son","ses","leur","leurs","par","car","donc","mais",
  // EN
  "the","is","are","of","to","in","for","on","with","how","do","does","i","my","what","a","an","and","want","can","could","would","you","me","it","this","that","there","where","when","which","who","about","please","need","be","am",
  // AR
  "في","من","على","الى","إلى","عن","ما","ماذا","هي","هو","كيف","اين","أين","هل","مع","او","أو","و","انا","أنا","اريد","أريد","لي","لا","نعم","هذا","هذه","ذلك","التي","الذي","كان","يمكن","بعد","قبل","حول","لو"
];

const SYNONYMS = {
  // Éducation
  "universites": "universite", "fac": "universite", "faculte": "universite", "facultes": "universite", "ecole": "universite", "institut": "universite", "campus": "universite",
  "licences": "licence", "diplome": "licence", "cursus": "licence", "etudes": "licence", "bachelor": "licence", "degree": "licence", "college": "universite", "university": "universite",
  "etudiante": "etudiant", "etudiants": "etudiant", "student": "etudiant", "students": "etudiant", "eleve": "etudiant", "lyceen": "etudiant",
  "informatiques": "informatique", "info": "informatique", "logiciel": "informatique", "programmation": "informatique", "code": "informatique", "dev": "informatique",
  "gestion": "gestion", "bi": "gestion", "management": "gestion", "mis": "gestion",
  "bac": "orientation", "baccalaureat": "orientation", "score": "orientation",
  "garantit": "propose", "garantir": "propose", "offre": "propose", "decouvrir": "liste", "connaitre": "liste", "trouver": "liste",
  // Aides financières
  "argent": "bourse", "aide": "bourse", "financement": "bourse", "subvention": "bourse", "scholarship": "bourse", "grant": "bourse", "oeuvres": "bourse",
  // Administration
  "identite": "cin", "perdue": "cin", "volee": "cin", "perte": "cin", "vol": "cin", "nationale": "cin", "id": "cin",
  "passeports": "passeport", "passport": "passeport", "voyage": "passeport", "biometrique": "passeport",
  "acte": "naissance", "extraits": "extrait", "etat": "extrait", "civil": "extrait", "birth": "naissance",
  "legaliser": "legalisation", "legalise": "legalisation", "certifier": "legalisation", "conforme": "legalisation", "copie": "legalisation", "signature": "legalisation", "municipalite": "legalisation", "commune": "legalisation",
  // Santé
  "secours": "urgence", "ambulance": "urgence", "hopital": "urgence", "samu": "urgence", "emergency": "urgence", "pompiers": "urgence", "police": "urgence",
  "assurance": "cnam", "mutuelle": "cnam", "remboursement": "cnam", "carnet": "cnam", "soins": "cnam", "couverture": "cnam", "maladie": "cnam", "amg": "cnam", "cnss": "cnam", "insurance": "cnam", "healthcare": "cnam",
  // Transport
  "bus": "transport", "train": "transport", "metro": "transport", "tram": "transport", "louage": "transport", "abonnement": "transport", "sncft": "transport", "transit": "transport",
  // Emploi
  "stage": "emploi", "stages": "emploi", "pfe": "emploi", "travail": "emploi", "cv": "emploi", "boulot": "emploi", "job": "emploi", "internship": "emploi", "recrutement": "emploi", "chomage": "emploi",
  "freelancer": "freelance", "independant": "freelance", "autoentrepreneur": "freelance", "entrepreneur": "startup", "entrepreneuriat": "startup", "startups": "startup", "creer": "startup", "patente": "freelance",
  // Agriculture / eau
  "goutte": "irrigation", "arrosage": "irrigation", "puits": "irrigation", "pompage": "irrigation", "fella": "agriculture", "agriculteur": "agriculture", "agricole": "agriculture", "ferme": "agriculture", "culture": "agriculture", "farm": "agriculture", "farmer": "agriculture",
  "secheresse": "eau", "water": "eau", "sonede": "eau", "pluie": "meteo", "weather": "meteo", "climat": "meteo",
  // Arabe
  "الجامعات": "جامعه", "كلية": "جامعه", "معهد": "جامعه", "طالب": "طالب", "طلبة": "طالب", "تلميذ": "طالب",
  "منحه": "بالمنحه", "مساعده": "منحه",
  "اسعاف": "طوارئ", "نجده": "طوارئ", "مستشفي": "طوارئ",
  "باسبور": "جواز", "سفر": "جواز",
  "تامين": "كنام", "علاج": "كنام", "صندوق": "كنام",
  "تربصات": "تربص", "وظيفه": "عمل", "شغل": "عمل", "تشغيل": "عمل",
  "ري": "ري", "فلاحه": "فلاحه", "ماء": "ماء", "مياه": "ماء", "ارض": "فلاحه",
  "حافلات": "نقل", "قطار": "نقل", "مترو": "نقل", "اشتراك": "نقل"
};

/* Intentions conversationnelles (phrases normalisées sans accents).
   Détectées avant le moteur TF-IDF pour gérer salutations, remerciements, etc. */
const INTENTS = {
  greeting: ["bonjour","bonsoir","salut","coucou","hello","hi","hey","salam","slt","bjr","good morning","good evening","good afternoon","bonne journee","bonne soiree","مرحبا","اهلا","اهلا وسهلا","السلام عليكم","سلام","صباح الخير","مساء الخير","عسلامه"],
  thanks: ["merci","merci beaucoup","mille mercis","thanks","thank you","thx","thank","شكرا","شكرا جزيلا","بارك الله فيك","يعطيك الصحه"],
  bye: ["au revoir","bye","goodbye","a bientot","a plus","a demain","see you","مع السلامه","بالسلامه","الى اللقاء","إلى اللقاء"],
  howareyou: ["ca va","comment ca va","comment vas tu","comment allez vous","tu vas bien","how are you","how are you doing","كيف حالك","كيف الحال","شلونك","لاباس","لا باس","اش حالك"],
  identity: ["qui es tu","qui etes vous","tu es qui","c est quoi ce site","who are you","what are you","من انت","من أنت","شكون انت","اش انت"],
  help: ["aide moi","aidez moi","besoin d aide","que sais tu faire","que peux tu faire","que savez vous faire","help","help me","what can you do","ساعدني","ماذا تستطيع","ماذا يمكنك"]
};

const KB_DATA = [
  {
    id: "universite_gestion",
    category: "education",
    keywords: ["gestion", "business", "computing", "isg", "ihec", "fseg", "essect", "esc", "informatique", "licence", "universite", "etudiant", "إعلامية", "تصرف", "جامعة", "إجازة", "management", "information", "systems", "e-business", "business intelligence"],
    fr: {
      q: "Quelles universités proposent une Licence en Informatique de Gestion (Business Computing) ?",
      a: "En Tunisie, la Licence en Informatique de Gestion (Business Computing : Business Intelligence / E-Business / Systèmes d'Information) est proposée dans plusieurs établissements publics :\n• Grand Tunis : ISG Tunis, ESSECT Tunis, IHEC Carthage, FSEG Tunis, ESC Manouba.\n• Centre & Sahel : ISG Sousse, FSEG Sousse, FSEG Mahdia, ISG Gabès.\n• Sud & Nord : FSEG Sfax, ISAEG Gafsa, FSEG Nabeul, FSJEG Jendouba.\nL'orientation s'effectue via orientation.tn selon le score du Baccalauréat (Économie-Gestion, Informatique, Mathématiques ou Sciences).",
      sec: "Enseignement Supérieur & Licences"
    },
    en: {
      q: "Which universities offer a Bachelor's in Business Computing / Management Information Systems?",
      a: "In Tunisia, the Bachelor's in Business Computing (Business Intelligence, E-Business, Information Systems) is offered at:\n• Greater Tunis: ISG Tunis, ESSECT, IHEC Carthage, FSEG Tunis, ESC Manouba.\n• Sahel & Center: ISG Sousse, FSEG Sousse, FSEG Mahdia.\n• South & North: FSEG Sfax, ISG Gabès, FSEG Nabeul.\nAdmissions go through orientation.tn.",
      sec: "Higher Education & Degrees"
    },
    ar: {
      q: "ما هي الجامعات التي توفر إجازة في الإعلامية المطبقة في التصرف؟",
      a: "تُدرّس الإجازة في الإعلامية المطبقة في التصرف (Business Computing) في عدة مؤسسات جامعية عمومية بتونس:\n• تونس الكبرى: المعهد العالي للتصرف بتونس (ISG)، المدرسة العليا للعلوم الاقتصادية والتجارية (ESSECT)، معهد الدراسات التجارية بقرطاج (IHEC)، وكلية العلوم الاقتصادية والتصرف بمنوبة.\n• الساحل والوسط: المعهد العالي للتصرف بسوسة (ISG Sousse)، كلية العلوم الاقتصادية والتصرف بسوسة والمهدية.\n• الجنوب والشمال: كلية العلوم الاقتصادية والتصرف بصفاقس، المعهد العالي للتصرف بقابس، وكلية نابل.\nيتم التوجيه عبر موقع orientation.tn.",
      sec: "التعليم العالي والإجازات"
    }
  },
  {
    id: "universite_info",
    category: "education",
    keywords: ["universite", "licence", "informatique", "science", "genie", "logiciel", "etudiant", "orientation", "essths", "fst", "isi", "insat", "isimm", "enetcom", "جامعة", "إجازة", "معلوميات", "إعلامية", "هندسة", "برمجيات", "computer", "science", "software", "engineering", "programmation"],
    fr: {
      q: "Quelles universités proposent une Licence en Sciences de l'Informatique ?",
      a: "En Tunisie, plusieurs établissements publics proposent la Licence en Sciences de l'Informatique ou Génie Logiciel :\n• Centre / Sahel : ESSTHS (Hammam Sousse), ISIMM (Monastir), ISSAT Sousse, ENET'Com & FSS (Sfax).\n• Grand Tunis : FST (Tunis), ISI (Ariana), INSAT, ISAMM (Manouba).\n• L'admission se fait via la plateforme nationale orientation.tn selon le score du Baccalauréat.",
      sec: "Enseignement Supérieur & Licences"
    },
    en: {
      q: "Which universities offer a Bachelor's degree in Computer Science?",
      a: "Accredited public institutions offering Computer Science / Software Engineering include ESSTHS (Hammam Sousse), ISIMM (Monastir), ISSAT Sousse, FSS & ENET'Com (Sfax), FST (Tunis), ISI (Ariana), and INSAT, via orientation.tn.",
      sec: "Higher Education & Degrees"
    },
    ar: {
      q: "ما هي الجامعات التي توفر إجازة في علوم الإعلامية؟",
      a: "توفر عدة مؤسسات عمومية الإجازة في علوم الإعلامية أو هندسة البرمجيات: ESSTHS بحمام سوسة، ISIMM بالمنستير، ISSAT سوسة، كلية العلوم بصفاقس، كلية العلوم بتونس FST، المعهد العالي للإعلامية بأريانة ISI، و INSAT عبر منصة orientation.tn.",
      sec: "التعليم العالي والإجازات"
    }
  },
  {
    id: "bourse",
    category: "education",
    keywords: ["bourse", "etudiant", "universite", "aide", "financiere", "inscription", "oouc", "ooun", "oous", "منحة", "طالب", "جامعة", "ترسيم", "scholarship", "student", "grant", "financement"],
    fr: {
      q: "Quelles sont les conditions pour obtenir une bourse universitaire ?",
      a: "La bourse universitaire est attribuée selon le revenu annuel des parents (inférieur au plafond légal) et l'inscription régulière dans un établissement supérieur. Le dépôt s'effectue en ligne sur le portail de l'Office des Œuvres Universitaires (OOUN / OOUC / OOUS) avant la date limite.",
      sec: "Enseignement Supérieur & Licences"
    },
    en: {
      q: "What are the requirements for a university scholarship?",
      a: "Scholarships depend on annual household income thresholds and regular academic enrollment. Apply online via the regional Office of University Welfare portal before the deadline.",
      sec: "Higher Education & Degrees"
    },
    ar: {
      q: "ما هي شروط الحصول على المنحة الجامعية؟",
      a: "تُسند المنحة الجامعية بناءً على الدخل السنوي للوالدين والترسيم المنتظم بالمؤسسة الجامعية عبر بوابة ديوان الخدمات الجامعية قبل الآجال المحددة.",
      sec: "التعليم العالي والإجازات"
    }
  },
  {
    id: "cin",
    category: "administration",
    keywords: ["cin", "carte", "identite", "carte nationale", "renouveler", "perte", "perdue", "vol", "بطاقة", "تعريف", "تجديد", "ضياع", "id", "card", "renew", "lost"],
    fr: {
      q: "Comment renouveler ma CIN ou déclarer une perte ?",
      a: "Présentez-vous au poste de police ou de la Garde Nationale de votre domicile muni de :\n1. Un extrait de naissance récent (moins de 3 mois).\n2. Un certificat de résidence.\n3. Une attestation de scolarité/inscription universitaire ou de travail.\n4. Deux photos d'identité récentes (plus le récépissé de déclaration en cas de perte/vol).",
      sec: "État Civil & Documents"
    },
    en: {
      q: "How do I renew my National ID or report it lost?",
      a: "Visit your local police or National Guard station with a recent birth certificate (< 3 months), proof of residence, proof of enrollment/employment, and 2 ID photos.",
      sec: "Civil Status & Documents"
    },
    ar: {
      q: "كيف أجدد بطاقة التعريف أو أُصرّح بضياعها؟",
      a: "توجه إلى مركز الأمن أو الحرس الوطني مرجع النظر مصحوباً بمضمون ولادة حديث (أقل من 3 أشهر)، شهادة إقامة، شهادة ترسيم أو عمل، وصورتين شمسيتين.",
      sec: "الحالة المدنية والوثائق"
    }
  },
  {
    id: "passeport",
    category: "administration",
    keywords: ["passeport", "passport", "biometrique", "voyage", "timbre", "جواز", "سفر", "جواز سفر", "باسبور", "travel", "renouvellement"],
    fr: {
      q: "Comment obtenir ou renouveler un passeport ?",
      a: "Pour un passeport, présentez-vous au poste de police ou de la Garde Nationale de votre lieu de résidence (ou au consulat si vous êtes à l'étranger) avec :\n1. Votre CIN (ou son récépissé).\n2. Un extrait de naissance récent.\n3. Le timbre fiscal correspondant au tarif en vigueur.\n4. L'ancien passeport en cas de renouvellement ou la déclaration en cas de perte.\nLes pièces exigées et les tarifs évoluent : vérifiez-les auprès du Ministère de l'Intérieur avant de vous déplacer.",
      sec: "État Civil & Documents"
    },
    en: {
      q: "How do I get or renew a passport?",
      a: "Go to your local police or National Guard station (or your consulate abroad) with your national ID (or its receipt), a recent birth certificate, the fiscal stamp at the current rate, and your old passport for a renewal or a loss declaration. Requirements and fees change, so check with the Ministry of Interior before going.",
      sec: "Civil Status & Documents"
    },
    ar: {
      q: "كيف أستخرج جواز سفر أو أجدده؟",
      a: "توجه إلى مركز الأمن أو الحرس الوطني بمقر إقامتك (أو إلى القنصلية إن كنت بالخارج) مصحوباً ببطاقة التعريف (أو وصلها)، مضمون ولادة حديث، الطابع الجبائي بالتعريفة الجاري بها العمل، وجواز السفر القديم في حالة التجديد أو تصريح الضياع. الوثائق والتعريفات قابلة للتغيير، لذا تثبّت لدى وزارة الداخلية قبل التنقل.",
      sec: "الحالة المدنية والوثائق"
    }
  },
  {
    id: "extrait_naissance",
    category: "administration",
    keywords: ["extrait", "naissance", "acte", "etat civil", "mairie", "municipalite", "مضمون", "ولادة", "حالة مدنية", "بلدية", "birth", "certificate"],
    fr: {
      q: "Comment obtenir un extrait de naissance ?",
      a: "L'extrait de naissance se retire auprès du bureau d'état civil de la municipalité où la naissance a été enregistrée, sur présentation de votre CIN (ou du livret de famille pour un proche). Certaines communes proposent aussi la demande en ligne : renseignez-vous auprès de votre municipalité.",
      sec: "État Civil & Documents"
    },
    en: {
      q: "How do I get a birth certificate?",
      a: "Request it from the civil registry office of the municipality where the birth was registered, with your national ID (or the family record book for a relative). Some municipalities also accept online requests, so check with yours.",
      sec: "Civil Status & Documents"
    },
    ar: {
      q: "كيف أحصل على مضمون ولادة؟",
      a: "يُسحب مضمون الولادة من مكتب الحالة المدنية بالبلدية التي سُجلت بها الولادة، بتقديم بطاقة التعريف (أو دفتر العائلة لأحد الأقارب). بعض البلديات توفر الطلب عن بعد أيضاً، فاستفسر لدى بلديتك.",
      sec: "الحالة المدنية والوثائق"
    }
  },
  {
    id: "legalisation",
    category: "administration",
    keywords: ["legalisation", "legaliser", "certification", "conforme", "copie", "signature", "municipalite", "تصحيح", "إمضاء", "مطابقة", "نسخة", "legalization", "certified", "copy"],
    fr: {
      q: "Où légaliser une signature ou certifier une copie conforme ?",
      a: "La légalisation de signature et la certification de copies conformes se font à la municipalité (ou à l'arrondissement) de votre résidence, avec votre CIN et l'original du document. Pour un document destiné à l'étranger, une authentification supplémentaire est généralement demandée auprès du Ministère des Affaires étrangères.",
      sec: "État Civil & Documents"
    },
    en: {
      q: "Where can I legalize a signature or certify a copy?",
      a: "Signature legalization and certified copies are handled at your local municipality with your national ID and the original document. Documents meant for use abroad usually need an extra authentication from the Ministry of Foreign Affairs.",
      sec: "Civil Status & Documents"
    },
    ar: {
      q: "أين أصحّح الإمضاء أو أطابق نسخة مع الأصل؟",
      a: "يتم تصحيح الإمضاء والمطابقة للأصل بالبلدية (أو المنطقة البلدية) التابع لها مقر إقامتك، بتقديم بطاقة التعريف والوثيقة الأصلية. أما الوثائق الموجهة للخارج فتتطلب عادةً توثيقاً إضافياً لدى وزارة الشؤون الخارجية.",
      sec: "الحالة المدنية والوثائق"
    }
  },
  {
    id: "urgence",
    category: "sante",
    keywords: ["urgence", "samu", "medecin", "hopital", "secours", "ambulance", "malade", "190", "198", "197", "طوارئ", "إسعاف", "مستشفى", "طبيب", "emergency", "doctor", "hospital", "pompiers", "police"],
    fr: {
      q: "Quels sont les numéros d'urgence médicale et de secours ?",
      a: "En cas d'urgence, composez gratuitement :\n• 190 : SAMU (Urgences médicales).\n• 198 : Protection Civile (Secours, incendies, accidents).\n• 197 : Police Secours.\nCes numéros fonctionnent 24h/24, même sans crédit téléphonique et avec un signal minimal.",
      sec: "Santé & Urgences"
    },
    en: {
      q: "What are the medical and rescue emergency numbers?",
      a: "Call free of charge 24/7: 190 (Medical Emergency/SAMU), 198 (Civil Protection), or 197 (Emergency Police). Works without airtime credit.",
      sec: "Health & Emergencies"
    },
    ar: {
      q: "ما هي أرقام الطوارئ الطبية والإسعاف؟",
      a: "اتصل مجاناً على مدار الساعة بـ: 190 (الإسعاف الطبي SAMU)، 198 (الحماية المدنية)، أو 197 (شرطة النجدة) حتى بدون رصيد.",
      sec: "قسم الصحة والطوارئ"
    }
  },
  {
    id: "cnam",
    category: "sante",
    keywords: ["cnam", "assurance", "maladie", "carnet", "soins", "remboursement", "couverture", "amg", "mutuelle", "كنام", "تأمين", "مرض", "علاج", "دفتر علاج", "insurance", "health", "coverage"],
    fr: {
      q: "Comment fonctionne la couverture médicale (CNAM, carnet de soins) ?",
      a: "La CNAM (Caisse Nationale d'Assurance Maladie) couvre les assurés sociaux et leurs ayants droit (conjoint, enfants, parfois étudiants). Les salariés y sont affiliés via leur employeur (CNSS / CNRPS). Les familles à revenu limité peuvent bénéficier de l'AMG (carnet de soins gratuit ou à tarif réduit). Pour une affiliation, un remboursement ou un carnet de soins, adressez-vous à votre bureau régional CNAM.",
      sec: "Santé & Urgences"
    },
    en: {
      q: "How does health coverage work (CNAM, care booklet)?",
      a: "CNAM, the national health insurance fund, covers insured workers and their dependents. Employees are affiliated through their employer (CNSS / CNRPS). Low-income families may qualify for the AMG scheme (free or reduced-rate care booklet). For enrollment or reimbursements, contact your regional CNAM office.",
      sec: "Health & Emergencies"
    },
    ar: {
      q: "كيف يعمل التأمين على المرض (الكنام، دفتر العلاج)؟",
      a: "يغطي الصندوق الوطني للتأمين على المرض (CNAM) المضمونين اجتماعياً وأولي الحق (الزوج، الأبناء، وأحياناً الطلبة). ينخرط الأجراء عبر مشغلهم (CNSS / CNRPS). وتستفيد العائلات محدودة الدخل من منظومة AMG (دفتر علاج مجاني أو بتعريفة مخفضة). للانخراط أو التعويض، توجه إلى المكتب الجهوي للكنام.",
      sec: "قسم الصحة والطوارئ"
    }
  },
  {
    id: "transport",
    category: "transport",
    keywords: ["transport", "bus", "train", "abonnement", "tarif", "reduit", "scolaire", "sncft", "sts", "transtu", "نقل", "حافلة", "قطار", "اشتراك", "transit", "pass", "metro", "louage"],
    fr: {
      q: "Comment obtenir un abonnement transport étudiant à tarif réduit ?",
      a: "Les élèves et étudiants bénéficient de 50 % à 75 % de réduction sur les réseaux régionaux (STS, Transtu) et ferroviaires (SNCFT). L'inscription se fait en ligne sur le portail national des abonnements ou au guichet avec l'attestation d'inscription et une photo.",
      sec: "Mobilité & Transport"
    },
    en: {
      q: "How do I get a reduced-fare student transit pass?",
      a: "Students receive 50% to 75% discounts on regional buses and national rail (SNCFT) with proof of enrollment and an ID photo.",
      sec: "Mobility & Transport"
    },
    ar: {
      q: "كيف أستخرج اشتراك نقل جامعي بتعريفة مخفضة؟",
      a: "يتمتع التلاميذ والطلبة بتخفيض من 50% إلى 75% في النقل الحضري والجهوي والسكك الحديدية (SNCFT) عبر البوابة الوطنية للاشتراكات أو بالشبابيك.",
      sec: "قسم النقل والتنقل"
    }
  },
  {
    id: "emploi_stage",
    category: "emploi",
    keywords: ["emploi", "stage", "pfe", "travail", "cv", "entreprise", "aneti", "projet", "job", "internship", "career", "عمل", "تربص", "شغل", "مشروع", "سيرة ذاتية", "recrutement", "chomage"],
    fr: {
      q: "Comment trouver un stage PFE ou un accompagnement emploi ?",
      a: "Consultez les bureaux d'emploi (ANETI) et les pôles étudiants entrepreneurs (PEET) de votre université. Préparez un CV mettant en avant vos projets techniques et certifications, et candidatez auprès des entreprises ou pépinières régionales.",
      sec: "Emploi, Stages & Numérique"
    },
    en: {
      q: "How do I find an internship or career support?",
      a: "Check national employment offices (ANETI) and university career centers, and highlight hands-on projects and certifications on your CV.",
      sec: "Jobs, Internships & Digital"
    },
    ar: {
      q: "كيف أبحث عن تربص أو مرافقة للتشغيل؟",
      a: "تواصل مع مكاتب التشغيل (ANETI) وأقطاب الطالب المبادر بجامعتك وجهّز سيرة ذاتية تبرز مشاريعك وشهاداتك.",
      sec: "التشغيل والتربصات والرقمنة"
    }
  },
  {
    id: "freelance",
    category: "emploi",
    keywords: ["freelance", "independant", "autoentrepreneur", "startup", "act", "entrepreneur", "entrepreneuriat", "creation", "patente", "فريلانس", "مبادر", "ناشئة", "مشروع", "self-employed", "business", "teletravail"],
    fr: {
      q: "Comment travailler en freelance ou lancer ma startup ?",
      a: "Pour travailler en freelance, vous pouvez vous déclarer comme travailleur indépendant (statut d'auto-entrepreneur, via l'administration fiscale et la CNSS). Pour un projet innovant, le label Startup Act donne accès à des avantages. Pour être accompagné, rapprochez-vous de l'APII, des pépinières et pôles étudiants entrepreneurs (PEET) de votre université, ainsi que de l'ANETI. Vérifiez les conditions en vigueur avant de vous lancer.",
      sec: "Emploi, Stages & Numérique"
    },
    en: {
      q: "How can I freelance or launch a startup?",
      a: "To freelance, register as self-employed (auto-entrepreneur status, through the tax administration and CNSS). Innovative projects can apply for the Startup Act label and its benefits. For support, contact APII, university incubators and student entrepreneur hubs (PEET), and ANETI. Check current conditions before starting.",
      sec: "Jobs, Internships & Digital"
    },
    ar: {
      q: "كيف أعمل كمستقل (فريلانس) أو أنشئ شركة ناشئة؟",
      a: "للعمل كمستقل يمكنك التصريح بنشاطك كعامل لحسابه الخاص (صفة المؤسسة الفردية/المبادر الذاتي لدى الإدارة الجبائية والصندوق الوطني للضمان الاجتماعي). وللمشاريع المبتكرة، تمنح علامة Startup Act امتيازات خاصة. وللمرافقة توجه إلى وكالة النهوض بالصناعة والتجديد (APII) وأقطاب الطالب المبادر بجامعتك ومكاتب التشغيل. تثبّت من الشروط الحالية قبل الانطلاق.",
      sec: "التشغيل والتربصات والرقمنة"
    }
  },
  {
    id: "agriculture_eau",
    category: "environnement",
    keywords: ["eau", "irrigation", "agriculture", "subvention", "crda", "apia", "sonede", "secheresse", "goutte", "meteo", "agriculteur", "ري", "فلاحة", "ماء", "مياه", "دعم", "water", "farming", "farm", "drip", "weather"],
    fr: {
      q: "Comment obtenir une aide pour l'irrigation ou la gestion de l'eau agricole ?",
      a: "Rapprochez-vous du CRDA (Commissariat Régional au Développement Agricole) de votre gouvernorat. Des subventions pour l'économie d'eau (irrigation goutte-à-goutte) peuvent être demandées avec l'appui de l'APIA ; l'eau potable relève de la SONEDE. Pour la météo, consultez l'Institut National de la Météorologie (INM). Les conditions et taux de subvention changent : confirmez-les auprès du CRDA.",
      sec: "Agriculture & Ressources"
    },
    en: {
      q: "How can I get support for irrigation or farm water management?",
      a: "Contact the CRDA (Regional Agricultural Development Commission) of your governorate. Water-saving subsidies (drip irrigation) can be requested with the support of APIA; drinking water is handled by SONEDE. For weather, check the National Institute of Meteorology (INM). Conditions and subsidy rates change, so confirm them with the CRDA.",
      sec: "Agriculture & Resources"
    },
    ar: {
      q: "كيف أحصل على دعم للري أو التصرف في المياه الفلاحية؟",
      a: "توجه إلى المندوبية الجهوية للتنمية الفلاحية (CRDA) بولايتك. يمكن طلب منح اقتصاد الماء (الري بالتقطير) بدعم من وكالة النهوض بالاستثمارات الفلاحية (APIA)، أما الماء الصالح للشرب فتتولاه الصوناد (SONEDE). وللاطلاع على الطقس راجع المعهد الوطني للرصد الجوي. الشروط ونسب الدعم تتغير، لذا تأكد منها لدى المندوبية.",
      sec: "الفلاحة والموارد"
    }
  }
];

const I18N = {
  fr: {
    app_title: "Portail National Sobre — Frugal AI 2026",
    skip: "Aller au contenu",
    net_hybrid: "En ligne (Hybride)",
    net_localonly: "En ligne (Moteur local)",
    net_offline: "Mode Hors-Ligne (Autonome)",
    sim_off: "⚡ Simuler coupure",
    sim_on: "⚡ Rétablir le réseau",
    theme_dark: "Activer le thème sombre",
    theme_light: "Activer le thème clair",
    lang_group: "Langue de l'interface",
    hero_title: "Assistant citoyen hybride : IA en ligne + moteur local sans Internet",
    hero_sub: "Connecté, il répond à tous les sujets grâce à l'IA. En cas de coupure ou d'erreur, il bascule instantanément sur le moteur local embarqué, sans rien perdre de la conversation.",
    tab_chat: "Assistant Hybride",
    tab_trans: "Transparence & Sobriété",
    tabs_label: "Sections",
    sug_label: "Exemples de questions :",
    chat_title: "Conversation",
    chat_log_label: "Historique de la conversation",
    persist_label: "Mémoriser sur cet appareil",
    new_chat: "Nouvelle conversation",
    confirm_clear: "Effacer la conversation en cours ?",
    input_label: "Votre message",
    placeholder: "Écrivez une question, un mot ou une phrase...",
    composer_hint: "Entrée pour envoyer, Maj+Entrée pour un saut de ligne.",
    btn_send: "Envoyer",
    btn_stop: "Arrêter",
    scroll_down: "Descendre en bas",
    welcome: "Bonjour ! Posez-moi n'importe quelle question. Connecté, je réponds sur tous les sujets grâce à l'IA en ligne. Hors-ligne, mon moteur local répond instantanément sur les universités, bourses, CIN, passeport, santé, transports, stages et agriculture.",
    welcome_local: "Bonjour ! Posez-moi vos questions. Cette version fonctionne avec le moteur local embarqué : universités, bourses, CIN, passeport, légalisation, santé, transports, stages, freelance et agriculture.",
    typing_thinking: "Réflexion…",
    typing_cloud: "Connexion à l'IA en ligne…",
    typing_local: "Recherche dans la base locale…",
    src_local: "Moteur Local Hors-Ligne",
    conf_cloud: "IA Générative En Ligne",
    conf_high: "Certitude élevée",
    conf_med: "Certitude moyenne",
    conf_low: "Hors base locale",
    fallback_note: "IA en ligne indisponible : réponse du moteur local.",
    copy: "Copier",
    copied: "Copié !",
    regen: "Régénérer",
    details: "Détails",
    go_to: "Voir la rubrique :",
    also_see: "À explorer aussi :",
    sys_offline: "Connexion coupée : le moteur local prend le relais.",
    sys_online: "Connexion rétablie.",
    sec_title: "Rubriques du Portail",
    s_edu: "Enseignement Supérieur & Licences", s_edu_d: "Universités, informatique de gestion, génie logiciel et bourses.",
    s_admin: "État Civil & Documents", s_admin_d: "CIN, passeport, extraits de naissance et légalisation.",
    s_sante: "Santé & Urgences", s_sante_d: "Numéros d'urgence (190 / 198), soins et couverture médicale.",
    s_trans: "Mobilité & Transport", s_trans_d: "Abonnements scolaires, tarifs réduits et lignes régionales.",
    s_emp: "Emploi, Stages & Numérique", s_emp_d: "Stages PFE, entrepreneuriat, freelance et services en ligne.",
    s_env: "Agriculture & Ressources", s_env_d: "Gestion de l'eau, subventions irrigation et météo.",
    r_greeting: "Bonjour ! Comment puis-je vous aider ?",
    r_thanks: "Avec plaisir ! N'hésitez pas si vous avez d'autres questions.",
    r_bye: "Au revoir et à bientôt !",
    r_howareyou: "Je vais très bien, merci ! Comment puis-je vous aider ?",
    r_identity: "Je suis l'assistant citoyen du Portail National Sobre. Je combine une IA en ligne (quand le réseau est disponible) et un moteur local embarqué qui fonctionne sans Internet.",
    r_help: "Je peux vous renseigner sur : universités et licences, bourses, CIN et passeport, extrait de naissance et légalisation, santé et CNAM, transport, emploi et stages, freelance, agriculture et eau.",
    r_help_cloud: "Connecté, je réponds aussi aux questions générales : explications, résumés, traductions, code, idées…",
    r_short: "Je n'ai pas bien saisi votre message. Pouvez-vous le reformuler avec quelques mots-clés ? Voici quelques pistes :",
    r_hello_prefix: "Bonjour ! Voici ce que j'ai trouvé :",
    r_oos: "Je n'ai pas de réponse précise sur « {kw} » dans ma base locale.",
    r_nocloud_hint: "L'IA en ligne n'est pas activée sur ce portail ; je réponds uniquement avec ma base embarquée.",
    r_offline_hint: "Reconnectez-vous pour obtenir une réponse ouverte de l'IA en ligne.",
    t_title: "Transparence, Sobriété & Limites",
    t_desc: "Architecture frugale adaptative : 0 octet réseau hors-ligne (moteur TF-IDF + règles embarqué), IA en ligne uniquement lorsque la connexion est active, et repli automatique en cas d'erreur.",
    m1: "Poids total embarqué", m2: "Dernière latence", m3: "Messages traités", m4: "Moteur actif",
    mode_cloud: "IA en ligne", mode_local: "Local 100%",
    th1: "Composant", th2: "Rôle", th3: "Poids",
    a_html: "Structure de l'interface", a_css: "Mise en page, animations & support RTL",
    a_kb: "Base de connaissances, synonymes & traductions", a_app: "Moteur hybride TF-IDF/règles, streaming & UI",
    a_local: "Local"
  },
  en: {
    app_title: "Frugal National Portal — Frugal AI 2026",
    skip: "Skip to content",
    net_hybrid: "Online (Hybrid)",
    net_localonly: "Online (Local engine)",
    net_offline: "Offline Mode (Autonomous)",
    sim_off: "⚡ Simulate outage",
    sim_on: "⚡ Restore network",
    theme_dark: "Switch to dark theme",
    theme_light: "Switch to light theme",
    lang_group: "Interface language",
    hero_title: "Hybrid civic assistant: online AI + offline local engine",
    hero_sub: "When connected, it answers any topic with AI. On an outage or error, it switches instantly to the embedded local engine without losing the conversation.",
    tab_chat: "Hybrid Assistant",
    tab_trans: "Transparency & Frugality",
    tabs_label: "Sections",
    sug_label: "Sample questions:",
    chat_title: "Conversation",
    chat_log_label: "Conversation history",
    persist_label: "Remember on this device",
    new_chat: "New conversation",
    confirm_clear: "Clear the current conversation?",
    input_label: "Your message",
    placeholder: "Type a question, a word or a sentence...",
    composer_hint: "Enter to send, Shift+Enter for a new line.",
    btn_send: "Send",
    btn_stop: "Stop",
    scroll_down: "Scroll to bottom",
    welcome: "Hello! Ask me anything. When connected, I answer any topic with online AI. Offline, my local engine answers instantly about universities, scholarships, ID cards, passports, health, transit, internships and agriculture.",
    welcome_local: "Hello! Ask me your questions. This version runs on the embedded local engine: universities, scholarships, ID cards, passports, legalization, health, transit, internships, freelancing and agriculture.",
    typing_thinking: "Thinking…",
    typing_cloud: "Contacting online AI…",
    typing_local: "Searching the local knowledge base…",
    src_local: "Offline Local Engine",
    conf_cloud: "Online Generative AI",
    conf_high: "High confidence",
    conf_med: "Medium confidence",
    conf_low: "Outside local base",
    fallback_note: "Online AI unavailable: answered by the local engine.",
    copy: "Copy",
    copied: "Copied!",
    regen: "Regenerate",
    details: "Details",
    go_to: "Go to section:",
    also_see: "Also explore:",
    sys_offline: "Connection lost: the local engine takes over.",
    sys_online: "Connection restored.",
    sec_title: "Portal Sections",
    s_edu: "Higher Education & Degrees", s_edu_d: "Universities, business computing, software engineering & grants.",
    s_admin: "Civil Status & Documents", s_admin_d: "National ID, passport, birth certificates, and legalization.",
    s_sante: "Health & Emergencies", s_sante_d: "Emergency numbers (190 / 198), clinics, and healthcare.",
    s_trans: "Mobility & Transport", s_trans_d: "Student passes, reduced fares, and regional transit.",
    s_emp: "Jobs, Internships & Digital", s_emp_d: "Internships, entrepreneurship, freelancing and online services.",
    s_env: "Agriculture & Resources", s_env_d: "Water management, irrigation subsidies, and weather.",
    r_greeting: "Hello! How can I help you?",
    r_thanks: "You're welcome! Feel free to ask anything else.",
    r_bye: "Goodbye, see you soon!",
    r_howareyou: "I'm doing great, thanks! How can I help you?",
    r_identity: "I'm the citizen assistant of the Frugal National Portal. I combine online AI (when the network is available) with an embedded local engine that works without Internet.",
    r_help: "I can help with: universities and degrees, scholarships, ID card and passport, birth certificates and legalization, health and CNAM, transit, jobs and internships, freelancing, agriculture and water.",
    r_help_cloud: "When connected, I also answer general questions: explanations, summaries, translations, code, ideas…",
    r_short: "I didn't quite get that. Could you rephrase it with a few keywords? Here are some ideas:",
    r_hello_prefix: "Hello! Here is what I found:",
    r_oos: "I don't have a precise answer about \"{kw}\" in my local base.",
    r_nocloud_hint: "Online AI is not enabled on this portal; I only answer from my embedded base.",
    r_offline_hint: "Reconnect to get an open-ended answer from the online AI.",
    t_title: "Transparency, Frugality & Limits",
    t_desc: "Adaptive frugal architecture: 0 network bytes offline (embedded TF-IDF + rules engine), online AI only while connected, and automatic fallback on errors.",
    m1: "Total embedded size", m2: "Last latency", m3: "Messages handled", m4: "Active engine",
    mode_cloud: "Online AI", mode_local: "Local 100%",
    th1: "Component", th2: "Role", th3: "Size",
    a_html: "Interface structure", a_css: "Layout, animations & RTL support",
    a_kb: "Knowledge base, synonyms & translations", a_app: "Hybrid TF-IDF/rules engine, streaming & UI",
    a_local: "Local"
  },
  ar: {
    app_title: "البوابة الوطنية المقتصدة — Frugal AI 2026",
    skip: "انتقل إلى المحتوى",
    net_hybrid: "متصل (هجين)",
    net_localonly: "متصل (محرك محلي)",
    net_offline: "وضع عدم الاتصال (مستقل)",
    sim_off: "⚡ محاكاة انقطاع",
    sim_on: "⚡ استعادة الشبكة",
    theme_dark: "تفعيل الوضع الداكن",
    theme_light: "تفعيل الوضع الفاتح",
    lang_group: "لغة الواجهة",
    hero_title: "مساعد مواطني هجين: ذكاء اصطناعي متصل + محرك محلي بدون إنترنت",
    hero_sub: "عند توفر الاتصال يجيب عن جميع المواضيع بالذكاء الاصطناعي، وعند الانقطاع أو الخطأ يتحول فوراً إلى المحرك المحلي المدمج دون فقدان المحادثة.",
    tab_chat: "المساعد الهجين",
    tab_trans: "الشفافية والترشيد",
    tabs_label: "الأقسام",
    sug_label: "أمثلة أسئلة:",
    chat_title: "المحادثة",
    chat_log_label: "سجل المحادثة",
    persist_label: "الحفظ على هذا الجهاز",
    new_chat: "محادثة جديدة",
    confirm_clear: "هل تريد مسح المحادثة الحالية؟",
    input_label: "رسالتك",
    placeholder: "اكتب سؤالاً أو كلمة أو جملة...",
    composer_hint: "اضغط Enter للإرسال، وShift+Enter لسطر جديد.",
    btn_send: "إرسال",
    btn_stop: "إيقاف",
    scroll_down: "الانتقال إلى الأسفل",
    welcome: "مرحباً! اسألني أي سؤال. عند توفر الاتصال أجيب عن جميع المواضيع بالذكاء الاصطناعي. وبدون إنترنت يجيب محركي المحلي فوراً حول الجامعات، المنح، بطاقة التعريف، جواز السفر، الصحة، النقل، التربصات والفلاحة.",
    welcome_local: "مرحباً! اطرح أسئلتك. تعمل هذه النسخة بالمحرك المحلي المدمج: الجامعات، المنح، بطاقة التعريف، جواز السفر، تصحيح الإمضاء، الصحة، النقل، التربصات، العمل الحر والفلاحة.",
    typing_thinking: "جارٍ التفكير…",
    typing_cloud: "الاتصال بالذكاء الاصطناعي…",
    typing_local: "البحث في القاعدة المحلية…",
    src_local: "المحرك المحلي بدون إنترنت",
    conf_cloud: "ذكاء توليدي متصل",
    conf_high: "ثقة عالية",
    conf_med: "ثقة متوسطة",
    conf_low: "خارج القاعدة المحلية",
    fallback_note: "الذكاء المتصل غير متاح: أجاب المحرك المحلي.",
    copy: "نسخ",
    copied: "تم النسخ!",
    regen: "إعادة التوليد",
    details: "التفاصيل",
    go_to: "توجيه للقسم:",
    also_see: "للاستكشاف أيضاً:",
    sys_offline: "انقطع الاتصال: المحرك المحلي يتولى الإجابة.",
    sys_online: "تمت استعادة الاتصال.",
    sec_title: "أقسام البوابة",
    s_edu: "التعليم العالي والإجازات", s_edu_d: "الجامعات، إعلامية التصرف، هندسة البرمجيات والمنح.",
    s_admin: "الحالة المدنية والوثائق", s_admin_d: "بطاقة التعريف، جواز السفر، ومضامين الولادة.",
    s_sante: "الصحة والطوارئ", s_sante_d: "أرقام الطوارئ (190 / 198) والرعاية الصحية.",
    s_trans: "النقل والتنقل", s_trans_d: "الاشتراكات المدرسية والتعريفات المخفضة.",
    s_emp: "التشغيل والتربصات والرقمنة", s_emp_d: "تربصات التخرج، ريادة الأعمال، العمل الحر والخدمات الرقمية.",
    s_env: "الفلاحة والموارد", s_env_d: "التصرف في المياه ومنح الري الفلاحي.",
    r_greeting: "مرحباً! كيف يمكنني مساعدتك؟",
    r_thanks: "على الرحب والسعة! لا تتردد في طرح أسئلة أخرى.",
    r_bye: "إلى اللقاء، وأراك قريباً!",
    r_howareyou: "أنا بخير، شكراً! كيف يمكنني مساعدتك؟",
    r_identity: "أنا المساعد المواطني للبوابة الوطنية المقتصدة. أجمع بين ذكاء اصطناعي متصل (عند توفر الشبكة) ومحرك محلي مدمج يعمل بدون إنترنت.",
    r_help: "يمكنني إفادتك حول: الجامعات والإجازات، المنح، بطاقة التعريف وجواز السفر، مضمون الولادة وتصحيح الإمضاء، الصحة والكنام، النقل، التشغيل والتربصات، العمل الحر، الفلاحة والمياه.",
    r_help_cloud: "وعند الاتصال أجيب أيضاً عن الأسئلة العامة: شروحات، تلخيصات، ترجمات، برمجة، أفكار…",
    r_short: "لم أفهم رسالتك جيداً. هل يمكنك إعادة صياغتها ببعض الكلمات المفتاحية؟ إليك بعض الاقتراحات:",
    r_hello_prefix: "مرحباً! إليك ما وجدته:",
    r_oos: "ليس لدي جواب دقيق حول «{kw}» في قاعدتي المحلية.",
    r_nocloud_hint: "الذكاء الاصطناعي المتصل غير مفعّل في هذه البوابة؛ أجيب فقط من قاعدتي المدمجة.",
    r_offline_hint: "أعد الاتصال بالإنترنت للحصول على إجابة مفتوحة من الذكاء الاصطناعي المتصل.",
    t_title: "الشفافية والترشيد والحدود",
    t_desc: "هندسة مقتصدة متكيفة: 0 بايت من الشبكة بدون اتصال (محرك TF-IDF وقواعد مدمج)، والذكاء المتصل فقط عند توفر الاتصال، مع تحول تلقائي عند الخطأ.",
    m1: "الحجم الإجمالي المدمج", m2: "آخر سرعة استجابة", m3: "الرسائل المعالجة", m4: "المحرك الحالي",
    mode_cloud: "ذكاء متصل", mode_local: "محلي 100%",
    th1: "المكون", th2: "الدور", th3: "الحجم",
    a_html: "هيكل الواجهة", a_css: "التخطيط والحركات ودعم RTL",
    a_kb: "قاعدة المعرفة والمرادفات والترجمات", a_app: "محرك هجين TF-IDF/قواعد، البث والواجهة",
    a_local: "محلي"
  }
};
