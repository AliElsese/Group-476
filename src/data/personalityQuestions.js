// 6 أسئلة ممتعة ومفصّلة بصريًا لتكوين بصمة شخصية الطالب ودمجها مع صورته الحقيقية بالذكاء الاصطناعي

export const PERSONALITY_QUESTIONS = [
  {
    id: 'vibe',
    question: 'دورك وطاقتك وسط جروب Front-476 عامل إزاي؟',
    subtitle: 'اختار أكتر حاجة بتعبر عنك فعلاً',
    options: [
      {
        id: 'energetic',
        emoji: '⚡',
        label: 'أول واحد يصحّي الكل ويعمل طاقة وحيوية',
        traitAr: 'طاقته معدية وبيملى المكان حيوية',
        titlePrefix: 'دينامو الجروب',
        visualCue: 'energetic radiant big smile, dynamic upbeat posture, subtle glowing sparks of energy',
      },
      {
        id: 'funny',
        emoji: '😂',
        label: 'برمي إفيه واحد يخلّي القاعة كلها تفطس ضحك',
        traitAr: 'خفيف الدم وصاحب أحلى إفيهات',
        titlePrefix: 'ملك الإفيه',
        visualCue: 'playful cheeky wide grin, raised expressive eyebrow, humorous witty joyful expression',
      },
      {
        id: 'calm',
        emoji: '☕',
        label: 'هادي ورايق مع مشروبي وبتابع ببساطة',
        traitAr: 'هادي ورايق وبياخد الدنيا ببساطة',
        titlePrefix: 'الرايق الهادي',
        visualCue: 'relaxed warm cozy confident smile, calm chill posture',
      },
      {
        id: 'organizer',
        emoji: '📋',
        label: 'منظّم ومجهّز النوتس وسابق دايمًا بخطوة',
        traitAr: 'منظم ومركز ودايمًا سابق بخطوة',
        titlePrefix: 'العقل المنظم',
        visualCue: 'smart confident focused smile, sharp neat polished vibe',
      },
      {
        id: 'night_owl',
        emoji: '🦉',
        label: 'كائن ليلي — شغلي وإبداعي كله بعد نص الليل',
        traitAr: 'كائن ليلي وإبداعه بيطلع بعد نص الليل',
        titlePrefix: 'المبدع الليلي',
        visualCue: 'cool late-night creative coder vibe, glowing crescent moon and tiny stars motif softly nearby',
      },
      {
        id: 'debater',
        emoji: '🎤',
        label: 'صاحب الجو والمناقشات الحماسية في القاعة',
        traitAr: 'حماسي وصاحب حضور قوي في كل نقاش',
        titlePrefix: 'نجم المناقشات',
        visualCue: 'charismatic expressive animated gesture, lively enthusiastic smile, stage-presence energy',
      },
    ],
  },
  {
    id: 'superpower',
    question: 'قوتك الخارقة وسط صحابك في الجروب إيه؟',
    subtitle: 'أكتر حاجة بيلجأولك فيها',
    options: [
      {
        id: 'fixer',
        emoji: '🛠️',
        label: 'قاهر الـ Bugs ومنقذ المواقف الصعبة',
        traitAr: 'منقذ المواقف الصعبة وقاهر الـ Bugs',
        visualCue: 'heroic confident pose with a tiny glowing lightbulb idea icon floating nearby',
      },
      {
        id: 'creative',
        emoji: '🎨',
        label: 'فنان الـ UI وصاحب الذوق واللمسة الفنية',
        traitAr: 'صاحب ذوق عالي ولمسة فنية مبدعة',
        visualCue: 'artistic creative flair, subtle colorful design accents and glowing color swatches floating softly',
      },
      {
        id: 'listener',
        emoji: '💛',
        label: 'السند والقلب الطيب اللي دايمًا يهون على الكل',
        traitAr: 'قلبه طيب ودايمًا سند لصحابه',
        visualCue: 'warm kind welcoming eyes, soft golden heartwarming aura',
      },
      {
        id: 'leader',
        emoji: '🚀',
        label: 'القائد اللي بيجمع الفريق ويخلّينا ننجز سوا',
        traitAr: 'قائد بالفطرة وبيجمع الكل على هدف واحد',
        visualCue: 'confident charismatic leader stance, subtle rising star or rocket trail motif',
      },
    ],
  },
  {
    id: 'code_error',
    question: 'لما الـ Code يضرب Error غريب قبل التسليم بساعة، شكلك بيبقى إيه؟',
    subtitle: 'دي هتدي تعبير وش وموقف كوميدي رهيب في الصورة 😄',
    options: [
      {
        id: 'this_is_fine',
        emoji: '🧘‍♂️',
        label: 'هادي جدًا ورايق أكن مفيش حاجة (This is fine 😂)',
        traitAr: 'أعصابه حديد ورايق حتى وسط الأزمات',
        visualCue: 'comically calm zen smile while tiny playful cartoon fire sparks or error icons float harmlessly behind',
      },
      {
        id: 'detective',
        emoji: '🕵️‍♂️',
        label: 'وضع المحقق كونان — تركيز 1000% لحد ما ألاقي السطر',
        traitAr: 'محقق ذكي ومبيسيبش المشكلة غير لما يحلها',
        visualCue: 'clever focused detective-like squinting smile, playful analytical genius energy',
      },
      {
        id: 'dramatic',
        emoji: '😱',
        label: 'دراما خفيفة وإيدي على راسي بس في الآخر بحلّها!',
        traitAr: 'بيعيش اللحظة بدراما لطيفة وبيبدع في النهاية',
        visualCue: 'funny playful lighthearted dramatic expression with a humorous sweat-drop comic vibe yet smiling',
      },
      {
        id: 'ai_pro',
        emoji: '🤖',
        label: 'ببتسم بثقة وأفتح AI وأنجزها في 5 دقايق',
        traitAr: 'ذكي وسريع البديهة وبيستغل التكنولوجيا بذكاء',
        visualCue: 'sly confident tech-wizard smirk with subtle futuristic holographic UI code snippets floating nearby',
      },
    ],
  },
  {
    id: 'world',
    question: 'لو صورتك الكاريكاتيرية في مكان بيعبّر عن عالمك، هيبقى فين؟',
    subtitle: 'اختار الخلفية اللي هترسم جو صورتك',
    options: [
      {
        id: 'dev_desk',
        emoji: '💻',
        label: 'مكتب مبرمج بالليل بشاشات كود وإضاءة نيون',
        traitAr: 'عالمه المفضل هو الكود والإضاءة النيون',
        visualCue: 'background of a cozy late-night developer desk with glowing code monitors and neon violet-cyan LED lights',
      },
      {
        id: 'cozy_cafe',
        emoji: '☕',
        label: 'كافيه دافئ مع قهوة ومزيكا هادية',
        traitAr: 'بيحب أجواء الكافيهات الدافئة والروقان',
        visualCue: 'background of a warm sunlit aesthetic coffee shop with soft bokeh lights and cozy vibes',
      },
      {
        id: 'gaming_room',
        emoji: '🎮',
        label: 'أوضة جيمنج بألوان RGB حماسية',
        traitAr: 'روحه حماسية وعاشق لعالم الجيمنج',
        visualCue: 'background of a vibrant modern RGB gaming studio with glowing purple and cyan lights',
      },
      {
        id: 'beach_sunset',
        emoji: '🏖️',
        label: 'بحر وغروب شمس وهدوء تام',
        traitAr: 'بيعشق السفر والبحر والانطلاق',
        visualCue: 'background of a breathtaking golden-hour beach sunset with warm ocean breeze vibes',
      },
      {
        id: 'outer_space',
        emoji: '🚀',
        label: 'فضاء وكواكب ونجوم وخيال واسع',
        traitAr: 'خياله واسع وطموحه ملهوش حدود',
        visualCue: 'background of a dreamy colorful cosmic galaxy with glowing stars and planets',
      },
      {
        id: 'art_studio',
        emoji: '🎨',
        label: 'ستوديو فني مليان ألوان وإبداع',
        traitAr: 'بيتنفس الفن والإبداع والتفاصيل الحلوة',
        visualCue: 'background of a bright creative artist studio with colorful canvases and warm studio lighting',
      },
    ],
  },
  {
    id: 'item',
    question: 'إيه أكتر حاجة في إيدك أو لبسك بتميّزك دايمًا؟',
    subtitle: 'هنحطها معاك في الكاريكاتير!',
    options: [
      {
        id: 'headphones',
        emoji: '🎧',
        label: 'السماعة والمزيكا بتاعتي',
        traitAr: 'عايش في عالمه مع المزيكا',
        visualCue: 'wearing stylish modern headphones around the neck or over ears with tiny subtle musical notes',
      },
      {
        id: 'coffee',
        emoji: '☕',
        label: 'القهوة أو الآيس كوفي أو الشاي',
        traitAr: 'مشروبه المفضل هو وقود يومه',
        visualCue: 'holding a steaming coffee mug or iced coffee cup happily',
      },
      {
        id: 'laptop',
        emoji: '💻',
        label: 'اللابتوب اللي عليه ستيكرز كتير',
        traitAr: 'دايمًا شغال على فكرة ومشروع جديد',
        visualCue: 'holding a sleek sticker-covered developer laptop',
      },
      {
        id: 'snacks',
        emoji: '🍕',
        label: 'البيتزا أو السناكس اللي بتظبط المود',
        traitAr: 'الأكل الحلو هو سر سعادته',
        visualCue: 'playfully holding a delicious slice of pizza or favorite snack with a big happy grin',
      },
      {
        id: 'sunglasses',
        emoji: '🕶️',
        label: 'نظارة شمس شيك وستايل رايق',
        traitAr: 'ستايله دايمًا شيك وملفت',
        visualCue: 'wearing cool stylish sunglasses pushed slightly down or on head, effortlessly cool vibe',
      },
      {
        id: 'camera_sketch',
        emoji: '📸',
        label: 'كاميرا أو نوتبوك رسم وأفكار',
        traitAr: 'بيوثّق اللحظات الحلوة وبيسجّل أفكاره',
        visualCue: 'holding a retro stylish camera or creative sketchbook',
      },
    ],
  },
  {
    id: 'style',
    question: 'اختار ستايل الرسم اللي تحب صورتك الكاريكاتيرية تطلع بيه 🎨',
    subtitle: 'كل ستايل بيطلع شكل مختلف ومبهر مع الحفاظ على ملامحك',
    options: [
      {
        id: 'pixar_3d',
        emoji: '✨',
        label: '3D أنيميشن حديث (Pixar Style)',
        traitAr: 'ستايل عصري وناعم وجذاب',
        visualCue: 'warm stylized 3D animated Pixar-style caricature portrait, soft cinematic rim lighting, expressive smooth 3D rendering',
      },
      {
        id: 'cyberpunk_neon',
        emoji: '🌆',
        label: 'سايبربانك نيون (Tech / Dev Vibe)',
        traitAr: 'ستايل تقني مستقبلي ومبهر',
        visualCue: 'stylish futuristic cyberpunk neon caricature portrait, glowing cyan and violet rim lighting, sleek modern tech developer atmosphere',
      },
      {
        id: 'anime',
        emoji: '⚔️',
        label: 'ستايل أنمي سينمائي (Modern Anime)',
        traitAr: 'ستايل أنمي حالم ومليان تفاصيل',
        visualCue: 'high-quality modern anime caricature portrait, Makoto Shinkai inspired cinematic lighting, expressive eyes, crisp clean linework',
      },
      {
        id: 'editorial_caricature',
        emoji: '🎭',
        label: 'كاريكاتير فكاهي مرسوم (Editorial Caricature)',
        traitAr: 'روحه فكاهية ومعبّرة جدًا',
        visualCue: 'classic humorous hand-drawn editorial caricature portrait, playful witty exaggeration of smile and expression, vibrant warm studio tones',
      },
      {
        id: 'vibrant_comic',
        emoji: '🌈',
        label: 'كوميك وألوان مبهجة (Comic Book)',
        traitAr: 'روحه مرحة ومليانة ألوان',
        visualCue: 'vibrant colorful modern comic-book caricature illustration, crisp ink outlines, halftone accents, bright cheerful palette',
      },
      {
        id: 'claymation',
        emoji: '🧸',
        label: 'صلصال مجسّم 3D (Claymation)',
        traitAr: 'مختلف ولطيف وله طابع خاص',
        visualCue: 'charming handcrafted 3D claymation stop-motion caricature portrait, soft studio macro lighting, cute tactile clay texture',
      },
      {
        id: 'watercolor',
        emoji: '🖌️',
        label: 'رسم يدوي بألوان مائية (Watercolor)',
        traitAr: 'ذوقه فني وهادئ',
        visualCue: 'hand-painted warm watercolor and ink caricature portrait, artistic pastel color washes, textured sketchbook aesthetic',
      },
      {
        id: 'street_pop',
        emoji: '🕶️',
        label: 'بوب آرت وجرافيتي (Pop Art)',
        traitAr: 'ستايل جريء ومختلف',
        visualCue: 'modern pop-art street-style caricature illustration, bold playful color blocking, trendy stylish energy',
      },
    ],
  },
];

export function buildPersonalityProfile(answers, customDetail = '') {
  const traits = [];
  const visualCues = [];
  const badges = [];
  let titlePrefix = 'نجم الجروب';

  for (const q of PERSONALITY_QUESTIONS) {
    const selectedId = answers[q.id];
    const option = q.options.find((o) => o.id === selectedId);
    if (!option) continue;

    if (q.id === 'vibe' && option.titlePrefix) {
      titlePrefix = option.titlePrefix;
    }
    traits.push(option.traitAr);
    visualCues.push(option.visualCue);
    badges.push(`${option.emoji} ${option.label.split('—')[0].trim()}`);
  }

  const trimmedCustom = (customDetail || '').trim();
  if (trimmedCustom) {
    visualCues.push(
      `Personal custom detail requested by the person: "${trimmedCustom}" — include it naturally and creatively in the portrait!`
    );
  }

  const title = `${titlePrefix} ✨`;
  const summary =
    traits.length > 0
      ? `شخصية ${traits.slice(0, 3).join('، و')}.`
      : 'شخصية مميزة ومحبوبة في الجروب!';

  const visualPrompt = visualCues.join('; ');

  return {
    title,
    summary,
    visualPrompt,
    badges: badges.slice(0, 4),
  };
}
