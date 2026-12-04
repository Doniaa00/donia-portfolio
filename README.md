# Donia Mabrouk — AI & Software Engineering Portfolio

A responsive, dependency-free portfolio showcasing applied machine learning, cybersecurity, software engineering, professional experience and certifications. Content is updated from the supplied December 2026 CV; previous projects and credential links remain available.

## Features
- Responsive layout, mobile navigation, project filtering and active navigation state.
- Eight projects, professional experience, technical skills, education and certifications.
- Downloadable résumé, GitHub and LinkedIn links, reading progress and back-to-top navigation.
- Accessible form labels, native input validation, keyboard controls and reduced-motion support.
- Two contact workflows: static email draft and PHP server-side validation with sticky values and escaped output. Neither workflow claims to send email automatically.

## Run locally

Static version (Python 3):

```bash
python -m http.server 8000
```

Open http://localhost:8000/index.html. The static form uses your email application to prepare a message; you must send it yourself. If JavaScript or an email handler is unavailable, use the direct email link.

PHP version (PHP 8+):

```bash
php -S localhost:8000
```

Open http://localhost:8000/portfolio.php. PHP validates POST requests, retains entered values after errors and provides a link to open an email draft on success. No database, SMTP server or storage is configured. To implement direct delivery, configure a secure backend and anti-abuse protections separately.

## Publish on GitHub Pages

Create an empty public repository named `donia-portfolio` in the `Doniaa00` GitHub account. From this directory:

```bash
git init
git add .
git commit -m "Redesign AI engineering portfolio"
git branch -M main
git remote add origin https://github.com/Doniaa00/donia-portfolio.git
git push -u origin main
```

In the repository, open **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, then select **main / (root)** and Save. The expected URL is `https://doniaa00.github.io/donia-portfolio/` after successful deployment. GitHub Pages serves `index.html` and does not execute PHP. `portfolio.php` is for a PHP-capable local or hosted server only.

## Structure

```text
index.html       Static portfolio / GitHub Pages entry point
portfolio.php    PHP-enabled portfolio and validation
styles.css       Shared responsive design
interaction.js   Navigation, filters, static form and scroll interactions
donia.html       Compatibility redirect to index.html
assets/          Original images and supplied CV
```

## Maintenance and privacy

Update both HTML and PHP pages when changing content. Review all CV metrics, project links and certification statuses before publishing. The supplied CV contains personal contact information, and the original portrait is included; obtain Donia's approval before making these publicly accessible. The site does not store or automatically transmit form data. The email client may retain drafts.

## Author

Donia Mabrouk — [GitHub](https://github.com/Doniaa00) · [LinkedIn](https://www.linkedin.com/in/donia-mabrouk-19030932a/)
