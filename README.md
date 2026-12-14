# Armed Police Battalion (APBN) — Website

Static homepage for the Armed Police Battalion, built with HTML, Tailwind CSS (CDN) and vanilla JavaScript.

## Structure

```
index.html        Page markup (Tailwind utility classes + Tailwind config)
css/style.css     Custom components, slider effects, accessibility modes
js/main.js        Slider, menus, search, language switch, accessibility tools
assets/img/       Logo (SVG), hero and leadership photos
```

## Features

- Hero slider (autoplay, arrows, dots, swipe, keyboard)
- Hover dropdown menus, collapsible mobile menu, sticky navigation
- বাংলা / English language switch
- Accessibility menu: text size, high contrast, grayscale, underlined links
- Search panel, back-to-top button, scroll-in animations

## Run locally

```bash
python -m http.server 5517
```

Then open http://localhost:5517.

## Libraries

- [Tailwind CSS](https://tailwindcss.com) (Play CDN — compile with the Tailwind CLI for production)
- [Lucide](https://lucide.dev) and [Font Awesome](https://fontawesome.com) icons
- Google Fonts: Hind Siliguri, Roboto
