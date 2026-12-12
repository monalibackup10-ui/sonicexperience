/**
 * All website copy for Sonic Experience — edit freely.
 * Sources: the business's own service posters, Google Business profile
 * description, address/phone and Google reviews supplied by the owner.
 */
const media = (file) => `${import.meta.env.BASE_URL}media/${file}`

export const business = {
  name: 'Sonic Experience',
  owner: 'Aatish Gaur',
  city: 'Nagpur, Maharashtra',
  phoneDisplay: '+91 95454 70030',
  phoneHref: 'tel:+919545470030',
  // Business WhatsApp — same number as the phone line. Change here if different.
  whatsappNumber: '919545470030',
  whatsappDisplay: '+91 95454 70030',
  address: ['Anand Rd, near Indora Square,', 'Bezonbagh, Nagpur,', 'Maharashtra 440004'],
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Sonic+Experience+Anand+Rd+Indora+Square+Bezonbagh+Nagpur+440004',
  instagram: { handle: '@sonic.experiencee', url: 'https://www.instagram.com/sonic.experiencee/' },
}

export const whatsappLink = (text = 'Hi Sonic Experience! I would like to enquire about an event.') =>
  `https://wa.me/${business.whatsappNumber}?text=${encodeURIComponent(text)}`

export const siteContent = {
  /** order = scroll order = 3D camera chapters (see getCameraPath in sceneConfig) */
  nav: [
    { id: 'home', label: 'Home' },
    { id: 'about', label: 'About' },
    { id: 'services', label: 'Services' },
    { id: 'setups', label: 'Event Setups' },
    { id: 'reviews', label: 'Reviews' },
    { id: 'contact', label: 'Contact' },
  ],

  about: {
    eyebrow: 'About Us',
    title: ['Nagpur’s sound', '& light experience.'],
    body: [
      'Sonic Experience is a premier DJ, sound and lighting service in Nagpur, Maharashtra. We provide sound and light rentals, sound equipment rentals and complete event sound and lighting packages.',
      'Our fleet of mini DJs on wheels and Baraats on wheels keeps the celebration moving, and our skilled DJs set the tone for nights people remember.',
    ],
    owner: { name: business.owner, role: 'Owner, Sonic Experience' },
    highlights: [
      { title: 'DJ Services', text: 'Skilled DJs who read the crowd and keep the floor full.' },
      { title: 'Sound & Light Rentals', text: 'Professional sound, lighting and stage equipment for hire.' },
      { title: 'Event Packages', text: 'Complete sound and lighting packages for every function.' },
      { title: 'DJs & Baraats on Wheels', text: 'Mobile setups that bring the party to the procession.' },
    ],
  },

  services: {
    eyebrow: 'Our Services',
    title: 'Everything your stage needs.',
    body: 'From the speakers to the structure — premium equipment, set up and run by our team.',
    items: [
      {
        id: 'sound',
        title: 'Sound System',
        image: media('sound-system.webp'),
        lead: 'Crystal clear highs, powerful lows — engineered for a premium listening experience.',
        text: 'Not just loud, perfectly balanced. High-definition sound that hits different.',
      },
      {
        id: 'lights',
        title: 'Lights',
        image: media('lights.webp'),
        lead: 'Lights that don’t just shine — they move with the music, turning every moment into a vibe.',
        text: 'Advanced lighting with sharp beams and immersive effects, built to create unforgettable atmospheres.',
      },
      {
        id: 'led',
        title: 'LED Wall',
        image: media('led-wall.webp'),
        lead: 'High-definition LED walls delivering stunning visuals. Every frame, crystal clear.',
        text: 'High brightness and seamless visuals, built for powerful stage presence.',
      },
      {
        id: 'sfx',
        title: 'SFX',
        image: media('sfx.webp'),
        lead: 'Advanced SFX delivering synchronized bursts and dynamic visuals, designed to amplify every performance.',
        text: 'Precision effects, perfectly timed — adding magic to every beat.',
      },
      {
        id: 'truss',
        title: 'Truss & Staging',
        image: media('truss.webp'),
        lead: 'High-strength truss systems for safe, stable rigging — designed for professional stage setups.',
        text: 'Strong structure. Flawless support. Built to hold the entire experience.',
      },
      {
        id: 'dj',
        title: 'DJ & Mini DJ on Wheels',
        image: media('haldi-2.webp'),
        photo: true,
        lead: 'Skilled DJs and mobile DJ setups that bring the music wherever the celebration goes.',
        text: 'Mesmerizing performances that set the tone for unforgettable celebrations.',
      },
    ],
  },

  setups: {
    eyebrow: 'Event Setups',
    title: 'Complete setups for every wedding function.',
    packages: [
      {
        id: 'sangeet',
        title: 'Sangeet Setup',
        photos: ['sangeet-1', 'sangeet-3', 'sangeet-4', 'sangeet-5', 'sangeet-2'].map((f) => media(`${f}.webp`)),
        features: [
          'Premium sound system',
          'Stunning LED wall display',
          'Dynamic DJ & stage lighting',
          'Crystal clear audio experience',
          'Complete Sangeet event setup',
        ],
      },
      {
        id: 'haldi',
        title: 'Haldi Setup',
        photos: ['haldi-1', 'haldi-2'].map((f) => media(`${f}.webp`)),
        features: [
          'Premium sound system',
          'Stunning LED wall display',
          'Dynamic DJ & stage lighting',
          'Crystal clear audio experience',
          'Complete Haldi event setup',
        ],
      },
      {
        id: 'barat',
        title: 'Barat on Wheels',
        photos: ['barat-1', 'barat-2'].map((f) => media(`${f}.webp`)),
        features: [
          'Powerful sound system',
          'Dynamic LED & lighting',
          'Baraat on wheels setup',
          'Crystal clear music & announcements',
          'Complete wedding Baraat experience',
        ],
      },
    ],
  },

  /** short vertical clips from real Sonic Experience event setups (public/media/video) */
  reels: {
    eyebrow: 'See it live',
    title: 'Our setups, in motion.',
    items: [
      { src: media('video/setup-6.mp4'), poster: media('video/setup-6.webp'), caption: 'Concert stage: LED wall, beams & smoke' },
      { src: media('video/setup-7.mp4'), poster: media('video/setup-7.webp'), caption: 'Flame FX & line-array stage' },
      { src: media('video/setup-8.mp4'), poster: media('video/setup-8.webp'), caption: 'CO2 jets over the LED wall' },
      { src: media('video/setup-1.mp4'), poster: media('video/setup-1.webp'), caption: 'Cold pyro & sparkler stage' },
      { src: media('video/setup-2.mp4'), poster: media('video/setup-2.webp'), caption: 'Beams, smoke & sparklers' },
      { src: media('video/setup-3.mp4'), poster: media('video/setup-3.webp'), caption: 'Ring lights & moving heads' },
      { src: media('video/setup-4.mp4'), poster: media('video/setup-4.webp'), caption: 'Full dance-floor setup' },
      { src: media('video/setup-5.mp4'), poster: media('video/setup-5.webp'), caption: 'Night-time ring-light canopy' },
    ],
  },

  reviews: {
    eyebrow: 'Customer Testimonials',
    title: 'What our clients say.',
    source: 'Google reviews',
    items: [
      {
        name: 'Shreya Kamble',
        text: 'Awesome experience with Sonic. They are so amazing and kind people with a perfect music experience I was looking for. It was a perfect event because of you guys and I genuinely recommend you to all the people for having their special days perfect with perfect sound and perfect team. The system is so stylish. You guys are going to get so successful. Consider me as your permanent client now. Really loved you guys. Best DJ I had for wedding event.',
        event: 'Wedding',
      },
      {
        name: 'Dj Mohit',
        text: 'Exceptional sound quality and a truly professional team! The setup was perfectly managed, the audio was crystal clear, and everything was ready on time. Their equipment performed flawlessly throughout the event, with excellent bass, balanced sound, and zero technical issues. The crew was cooperative, responsive, and handled everything smoothly. Highly recommended for weddings, club events, concerts, and private functions. Looking forward to working with them again!',
        event: 'Event',
      },
      {
        name: 'Suchita Borekar',
        text: 'Absolutely loved the Sangeet experience with Sonic Experience! Amazing vibes, energetic music, and smooth arrangements made the evening truly special. The team kept the celebration lively from start to finish. Great experience and highly recommended!',
        event: 'Sangeet',
      },
      {
        name: 'Harsh Madankar',
        text: 'I had an excellent experience with Sonic Experience. The entire team was highly professional, well-coordinated, and ensured everything was managed efficiently.',
        event: 'Event',
      },
    ],
  },

  contact: {
    eyebrow: 'Contact',
    title: 'Let’s make it loud.',
    body: 'Tell us about your function and we’ll put together the right sound, lights and setup for it.',
    eventTypes: ['Sangeet', 'Haldi', 'Barat on Wheels', 'Wedding / Reception', 'Birthday / Private Party', 'Corporate Event', 'Other'],
  },
}
