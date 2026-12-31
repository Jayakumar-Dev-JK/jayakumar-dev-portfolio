// Site-wide values in one place. Bracketed values are placeholders: nothing renders them (see isPlaceholder).
export const siteConfig = {
  contact: {
    // The home page's contact section. The footer's "Get in touch" lands here and focuses the Name field.
    href: '/#contact',
    sectionId: 'contact',
    firstFieldId: 'name',
    // The resume is the one published in the admin (Resume page), read at runtime; set a URL here to override it.
    resumeUrl: '',
    email: '[YOUR EMAIL]',
    city: '[YOUR CITY]',
    behance: 'https://www.behance.net/Jayakumar_JK',
    linkedin: 'https://www.linkedin.com/in/jayakumar-designs/',
  },
};

export const isPlaceholder = (value) => typeof value !== 'string' || !value.trim() || /^\[.*\]$/.test(value.trim());
