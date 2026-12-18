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
    question: 'تحب جو الكاريكاتير بتاعك يكون عامل إزاي؟',
    subtitle: 'اختار الستايل اللي يعجبك',
    options: [
      {
        id: 'vibrant_comic',
        emoji: '🌈',
        label: 'ألوان مبهجة وستايل كوميك مرح',
        traitAr: 'روحه مرحة ومليانة ألوان',
        visualCue: 'vibrant colorful modern comic-book caricature illustration, crisp ink outlines, bright cheerful palette',
      },
      {
        id: 'pixar_3d',
        emoji: '✨',
        label: 'ستايل 3D لطيف زي أفلام الأنيميشن الحديثة',
        traitAr: 'ستايل عصري وناعم وجذاب',
        visualCue: 'warm stylized 3D animated film caricature portrait, soft cinematic rim lighting, smooth expressive rendering',
      },
      {
        id: 'watercolor',
        emoji: '🖌️',
        label: 'رسم يدوي بألوان مائية دافئة وراقية',
        traitAr: 'ذوقه فني وهادئ',
        visualCue: 'hand-painted warm watercolor and ink caricature portrait, textured cream sketchbook aesthetic',
      },
      {
        id: 'street_pop',
        emoji: '🕶️',
        label: 'ستايل بوب آرت عصري وشبابي',
        traitAr: 'ستايل جريء ومختلف',
        visualCue: 'modern pop-art caricature illustration, bold playful color blocking, trendy stylish energy',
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
