# BrandMotion 🎨

**Create branded, animated social media content for your business in minutes.**

BrandMotion is a browser-based web application that helps businesses create professional branded social media content. Users can select templates, customize their brand identity, add logos and colors, and export designs as GIF, MP4 video, or high-resolution PNG.

## 🚀 Live Demo

Coming soon!

## 👀 Preview

<!-- Add your application screenshot or GIF here -->

![BrandMotion Preview](BrandMotion.jpeg)

## 💡 Why I Built It

Small businesses need fresh, consistent social media content but often lack the time, design skills, or budget to hire a designer.

BrandMotion simplifies this process by allowing users to create customized animated social media posts in minutes without requiring professional design skills.

## ✨ Features

- 7 Animated Templates: Promo Offer, Announcement, Quote, Product Launch, Event Invite, Testimonial, and We're Hiring.
- Brand Kit: Customize business name, upload logos, select color palettes, and choose fonts and visual styles.
- 5 Social Media Formats: LinkedIn Post, LinkedIn Link Post, LinkedIn Banner, Story/Reel, and YouTube Thumbnail.
- Animated Backgrounds: Choose waves, floating shapes, stripes, or custom photos.
- Live Preview: See design changes instantly while editing.
- Multiple Export Options: Download animated GIFs, MP4 videos, or full-resolution PNG images.
- Smooth Loop: Create seamlessly repeating GIF animations.
- Privacy-Friendly: Runs entirely in the browser. Uploaded logos and photos remain on the user's device.

## ⚙️ How It Works

Each design is rendered using HTML Canvas through a time-based rendering function:

`render(state, progress)`

The same rendering logic powers the live preview and export process, helping ensure consistency between the displayed design and downloaded output.

The layout engine adapts designs to different social media aspect ratios, while automatic text fitting helps maintain balanced layouts.

## 🛠️ Technologies Used

- HTML5
- CSS3
- JavaScript (Vanilla JS)
- HTML5 Canvas
- gif.js
- MediaRecorder API

## ▶️ How to Run

1. Clone or download this repository.
2. Open the project folder.
3. Open `index.html` in Google Chrome or Microsoft Edge.
4. Start creating branded animated content.

**Note:** GIF export uses the gif.js encoder from a CDN and requires an internet connection.

## 🔮 Future Improvements

- Save brand kits and projects using Local Storage.
- Add more templates.
- Introduce a drag-and-drop editor.
- Add social media scheduling.
- Integrate AI-assisted copywriting.

## 👩‍💻 Developed By

Lakshani Lasintha
