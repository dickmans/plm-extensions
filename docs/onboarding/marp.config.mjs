// Marp settings for the onboarding slides.
// The Markdown files stay plain Markdown (readable on GitHub). Each "##" heading starts a new slide,
// each "#" heading starts a title slide, so no slide separators are needed in the text.
export default {
  html: true,
  allowLocalFiles: false,
  options: {
    headingDivider: [1, 2, 3],
    // Slide look: simple, high contrast, readable when projected
  },
  theme: 'onboarding',
  themeSet: ['./brand.css', './theme.css'],
  // Files that are not slide content
  ignoreFiles: ['node_modules/**', 'dist/**']
};
