// 6 أسئلة ممتعة وسريعة لتكوين بصمة شخصية الطالب ودمجها مع صورته الحقيقية بالذكاء الاصطناعي

export const PERSONALITY_QUESTIONS = [
  {
    id: 'vibe',
    question: 'لو دخلت القاعة الصبح والكل لسه نايم، دورك إيه؟',
    subtitle: 'اختار أكتر حاجة بتعبر عنك فعلاً',
    options: [
      {
        id: 'energetic',
        emoji: '⚡',
        label: 'أول واحد يصحّي الكل ويعمل دوشة حلوة وطاقة',
        traitAr: 'طاقته معدية وبيملى المكان حيوية',
        titlePrefix: 'دينامو القاعة',
        visualCue: 'energetic radiant smile, subtle golden lightning sparkles around, dynamic upbeat posture',
      },
      {
        id: 'funny',
        emoji: '😂',
        label: 'برمي إفيه واحد يخلّي القاعة كلها تفطس ضحك',
        traitAr: 'خفيف الدم وصاحب أحلى إفيهات',
        titlePrefix: 'ملك الإفيه',
        visualCue: 'playful cheeky wide grin, raised expressive eyebrow, humorous comic-style joy and laughter vibes',
      },
      {
        id: 'calm',
        emoji: '☕',
        label: 'قاعد في هدوء مع مشروبي المفضل وبتابع بصمت رايق',
        traitAr: 'هادي ورايق وبياخد الدنيا ببساطة',
        titlePrefix: 'الرايق الهادي',
        visualCue: 'relaxed warm cozy smile, holding a steaming coffee or tea mug, calm golden morning sunlight',
      },
      {
        id: 'organizer',
        emoji: '📋',
        label: 'مجهّز النوتس والأسئلة ومستعد نبدأ فورًا',
        traitAr: 'منظم ومركز ودايمًا سابق بخطوة',
        titlePrefix: 'العقل المنظم',
        visualCue: 'confident smart expression, holding a neat colorful notebook and pen, crisp bright studio atmosphere',
      },
    ],
  },
  {
    id: 'superpower',
    question: 'صحابك في الجروب بيلجأولك دايمًا لما يحتاجوا إيه؟',
    subtitle: 'قوتك الخارقة وسط الدفعة',
    options: [
      {
        id: 'fixer',
        emoji: '🛠️',
        label: 'حل مشكلة صعبة أو إنقاذ موقف في آخر لحظة',
        traitAr: 'منقذ المواقف الصعبة',
        visualCue: 'heroic playful pose with a glowing lightbulb idea icon floating nearby',
      },
      {
        id: 'creative',
        emoji: '🎨',
        label: 'فكرة جديدة، ذوق حلو، أو لمسة فنية مختلفة',
        traitAr: 'صاحب خيال ولمسة فنية مبدعة',
        visualCue: 'artistic creative flair, colorful paint splashes and sparkles softly in the background',
      },
      {
        id: 'listener',
        emoji: '💛',
        label: 'كلمة حلوة، نصيحة من القلب، أو حد يسمعهم',
        traitAr: 'قلبه طيب ودايمًا سند لصحابه',
        visualCue: 'warm compassionate eyes, soft glowing warm pastel hearts and sunlit aura',
      },
      {
        id: 'leader',
        emoji: '🚀',
        label: 'تقسيم الشغل وتجميع الفريق عشان ننجز سوا',
        traitAr: 'قائد بالفطرة وبيجمع الكل على هدف واحد',
        visualCue: 'confident charismatic smile, subtle rocket or star trail motif in the background',
      },
    ],
  },
  {
    id: 'deadline',
    question: 'لما يكون فيه تسليم أو امتحان بكرة، بتتعامل إزاي؟',
    subtitle: 'بصراحة ومن غير تجميل 😄',
    options: [
      {
        id: 'last_minute',
        emoji: '🔥',
        label: 'بطل الدقيقة 90 — الإبداع كله بيطلع قبل التسليم بساعة!',
        traitAr: 'بيبدع تحت الضغط وفي اللحظات الأخيرة',
        visualCue: 'playful dramatic wind-blown energy, tiny comical ticking clock doodle in the background',
      },
      {
        id: 'early_bird',
        emoji: '✅',
        label: 'مخلّص من بدري وبراجع في روقان تام',
        traitAr: 'ملتزم ومرتّب ومبيحبش التوتر',
        visualCue: 'serene proud smile, clean neat stars and checkmark doodles softly floating',
      },
      {
        id: 'team_study',
        emoji: '🤝',
        label: 'بفتح كول مع صحابي نذاكر شوية ونضحك كتير',
        traitAr: 'بيحب اللمة والعمل الجماعي',
        visualCue: 'friendly lively expression, wearing stylish headphones around the neck',
      },
      {
        id: 'improviser',
        emoji: '🎩',
        label: 'بتصرّف بذكاء وببهر الكل في الآخر كأنه سحر',
        traitAr: 'ذكي وسريع البديهة وبيتصرف في أي موقف',
        visualCue: 'clever amused smirk, subtle magical sparkles around',
      },
    ],
  },
  {
    id: 'item',
    question: 'إيه الحاجة اللي لو ضاعت منك يومك يبوظ؟',
    subtitle: 'هنحاول نلمّح ليها في الكاريكاتير بتاعك!',
    options: [
      {
        id: 'headphones',
        emoji: '🎧',
        label: 'السماعة والمزيكا بتاعتي',
        traitAr: 'عايش في عالمه الخاص مع المزيكا',
        visualCue: 'wearing cool colorful headphones, tiny floating musical notes in the background',
      },
      {
        id: 'coffee',
        emoji: '🥤',
        label: 'القهوة أو الآيس كوفي أو الشاي',
        traitAr: 'مشروبه المفضل هو وقود اليوم',
        visualCue: 'holding an iced coffee or warm mug with a happy grin',
      },
      {
        id: 'laptop',
        emoji: '💻',
        label: 'اللابتوب أو الموبايل والشاحن',
        traitAr: 'دايمًا متصل وشغال على حاجة جديدة',
        visualCue: 'subtle modern tech-savvy vibe with colorful stickers aesthetic in the background',
      },
      {
        id: 'snacks',
        emoji: '🍕',
        label: 'الأكل والسناكس اللي بتظبط المود',
        traitAr: 'الأكل الحلو هو سر سعادته',
        visualCue: 'cheerful joyful expression with cute subtle snack or donut doodle accents in background',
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

export function buildPersonalityProfile(answers) {
  const traits = [];
  const visualCues = [];
  const badges = [];
  let titlePrefix = 'نجم الدفعة';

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

  const title = `${titlePrefix} ✨`;
  const summary =
    traits.length > 0
      ? `شخصية ${traits.slice(0, 3).join('، و')}.`
      : 'شخصية مميزة ومحبوبة في الدفعة!';

  const visualPrompt = visualCues.join('; ');

  return {
    title,
    summary,
    visualPrompt,
    badges: badges.slice(0, 4),
  };
}
