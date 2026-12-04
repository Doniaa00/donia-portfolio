<?php
function e($v) { return htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
$fields = json_decode('["full_name", "email", "phone", "company", "service_type", "timeline", "budget", "project_description", "additional_info"]', true);
$options = json_decode('{"service_type": ["web-dev", "database", "desktop", "mobile", "ml-model", "data-analysis", "ai-integration", "consultation", "code-review", "other"], "timeline": ["urgent", "1-month", "1-3-months", "3-6-months", "flexible"], "budget": ["under-500", "500-2000", "2000-5000", "5000-plus", "negotiable"]}', true);
$values = array_fill_keys($fields, ''); $errors = []; $draft = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
 foreach ($fields as $field) {
  $raw = $_POST[$field] ?? ''; $values[$field] = is_string($raw) ? trim($raw) : '';
  if (!is_string($raw) || strlen($values[$field]) > (in_array($field, ['project_description','additional_info']) ? 2000 : 200)) $errors[] = 'Invalid or overly long field: '.$field;
 }
 foreach (['full_name','email','service_type','timeline','project_description'] as $field) if ($values[$field] === '') $errors[] = 'Required: '.str_replace('_',' ',$field);
 if (!filter_var($values['email'], FILTER_VALIDATE_EMAIL)) $errors[] = 'Enter a valid email address.';
 if (strlen($values['project_description']) < 20) $errors[] = 'Describe the project in at least 20 characters.';
 if ($values['phone'] !== '' && (!preg_match('/^[+0-9 ()-]+$/D', $values['phone']) || strlen(preg_replace('/\D/', '', $values['phone'])) < 8)) $errors[] = 'Enter a valid phone number.';
 foreach ($options as $field => $allowed) if ($values[$field] !== '' && !in_array($values[$field], $allowed, true)) $errors[] = 'Invalid selection: '.$field;
 if (!$errors) { $body = ''; foreach ($values as $key=>$value) $body .= ucfirst(str_replace('_',' ',$key)).': '.$value."\n"; $draft = 'mailto:donia.mabrouk@outlook.com?subject='.rawurlencode('Portfolio service request').'&body='.rawurlencode($body); }
 else http_response_code(422);
}
?><!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Donia Mabrouk — software engineering student focused on applied AI, machine learning and cybersecurity."><title>Donia Mabrouk | AI & Software Engineering</title><link rel="stylesheet" href="styles.css"><script src="interaction.js" defer></script></head><body id="top"><a class="skip" href="#main">Skip to content</a><div id="progress"></div><header><nav class="wrap nav" aria-label="Main navigation"><a class="brand" href="#top"><span class="monogram">DM</span> Donia Mabrouk</a><button id="menu" aria-expanded="false" aria-controls="navlinks" type="button">Menu</button><div id="navlinks"><a href="#about">About</a><a href="#projects">Projects</a><a href="#experience">Experience</a><a href="#skills">Skills</a><a href="#contact">Contact</a></div><a class="navcv" href="assets/Donia_Mabrouk_CV.pdf" download>Download CV ↗</a></nav></header><main id="main" class="wrap"><section id="about" class="hero"><div><div class="eyebrow"><span class="dot"></span> AVAILABLE FEBRUARY 2027 · PFE / JUNIOR AI ROLE</div><h1>Engineering AI<br>for <em>real-world trust.</em></h1><p class="intro">I'm Donia Mabrouk, a final-year Software Engineering student building reliable machine learning systems at the intersection of AI and cybersecurity.</p><div class="actions"><a class="primary" href="#projects">Explore my work ↓</a><a class="secondary" href="assets/Donia_Mabrouk_CV.pdf" download>Download résumé ↗</a></div><div class="social"><a href="https://github.com/Doniaa00">GitHub ↗</a><a href="https://www.linkedin.com/in/donia-mabrouk-19030932a/">LinkedIn ↗</a><span>Ben Arous, Tunisia</span></div></div><aside class="profile"><img src="assets/doudou.jpeg" alt="Donia Mabrouk"><div><span class="eyebrow">PROFILE / 01</span><h2>Donia Mabrouk</h2><p>Applied AI · Software Engineering</p><p class="muted">MUST University · Class of 2027</p></div></aside></section><div class="stats"><div><strong>3.82<span>/4</span></strong><small>GPA · Top of class</small></div><div><strong>0.86</strong><small>Fraud model ROC-AUC</small></div><div><strong>~700</strong><small>Deepfake project tests</small></div><div><strong>8,200+</strong><small>Enterprise guide files</small></div></div><section id="projects"><div class="sectionhead"><div><span class="eyebrow">01 / SELECTED WORK</span><h2>From research to implementation.</h2></div><p>Applied AI, secure systems and engineering projects.</p></div><div class="filters" aria-label="Filter projects"><button data-filter="all" aria-pressed="true">All projects</button><button data-filter="ai" aria-pressed="false">AI / ML</button><button data-filter="security" aria-pressed="false">Security</button><button data-filter="software" aria-pressed="false">Software</button></div><div class="project-grid"><article class="project" data-kind="ai security"><div class="project-top"><span>AI · Security</span><span>01</span></div><h3>Audio deepfake detection</h3><small>Team lead · Sep 2026–present</small><p>Classifies voice recordings as authentic, synthetic or uncertain. CNN on log-Mel spectrograms against an MFCC + SVM baseline; calibrated risk scoring and cross-dataset evaluation.</p><div class="metric">~700 automated tests</div><p class="tech">Python | PyTorch | Scikit-learn | W&B</p><a class="link" href="https://github.com/kahlanzzi/voice-spoofing-detection" target="_blank" rel="noopener">View repository ↗</a></article><article class="project" data-kind="ai security"><div class="project-top"><span>AI · Fraud</span><span>02</span></div><h3>STEG customer fraud detection</h3><small>2026</small><p>Benchmarked four models on 135,000+ utility clients with leak-safe client-level features; deployed a Streamlit dashboard.</p><div class="metric">0.86 ROC-AUC</div><p class="tech">Python | LightGBM | Pandas | Streamlit</p><a class="link" href="https://github.com/Doniaa00/steg-fraud-detection" target="_blank" rel="noopener">View repository ↗</a></article><article class="project" data-kind="ai software"><div class="project-top"><span>AI · Forecasting</span><span>03</span></div><h3>PharmaSmart</h3><small>2026</small><p>Demand forecasting and expiry-risk models served through Flask and MySQL, with CI/CD retraining.</p><div class="metric">80%+ forecast accuracy</div><p class="tech">TensorFlow | Flask | MySQL | GitHub Actions</p><span class="muted">Academic project</span></article><article class="project" data-kind="ai security"><div class="project-top"><span>AI · Healthcare</span><span>04</span></div><h3>Patient recognition & secure data</h3><small>2025</small><p>Real-time facial recognition with encrypted, role-based patient data behind a Flask API.</p><div class="metric">70% faster record retrieval</div><p class="tech">OpenCV | Flask | MySQL</p><span class="muted">Academic project</span></article><article class="project legacy" data-kind="software">
<h3>Library Management System</h3>
<img alt="Library Management System GUI" loading="lazy" src="assets/Library.PNG"/>
<p><strong>Java | GUI | Library Management</strong></p>
<p>
        A Java-based library management system featuring a graphical user interface (GUI) 
        for managing books, members, and borrowing transactions. The system includes search, 
        add, update, and delete functionalities for library records.
    </p>
<p><strong>Key Learning Outcomes:</strong> GUI development in Java, object-oriented programming, 
        data management, and user-friendly interface design.</p>
<a class="link" href="https://github.com/Doniaa00/LibraryManagementSystem" rel="noopener" target="_blank">
        View GitHub Repository →
    </a>
</article><article class="project legacy" data-kind="software">
<h3>StaySmart Hotel Reservation System</h3>
<img alt="StaySmart Database Design" loading="lazy" src="assets/HubaStyle.PNG"/>
<img alt="StaySmart Database Design" loading="lazy" src="assets/HotelReservation.PNG"/>
<p><strong>MySQL | ER Diagram | Relational Design</strong></p>
<p>
            A database-driven hotel reservation system designed with a strong
            focus on normalization, data integrity, and real-world business logic.
        </p>
<p><strong>Key Learning Outcomes:</strong> ER modeling, relational constraints,
            SQL-based data management.</p>
<a class="link" href="https://github.com/Doniaa00/StaySmartReservationSystem" rel="noopener" target="_blank">
            View GitHub Repository →
        </a>
</article><article class="project legacy" data-kind="software">
<h3>Secure Quiz Application</h3>
<p><strong>Java | Spring Boot | Security Principles</strong></p>
<p>
            A secure backend quiz application implementing authentication,
            authorization, and role-based access control using Spring Boot.
        </p>
<p><strong>Key Learning Outcomes:</strong> Secure application design,
            backend validation, REST principles.</p>
<a class="link" href="https://github.com/Doniaa00/secure-quiz-app" rel="noopener" target="_blank">
            View GitHub Repository →
        </a>
</article><article class="project legacy" data-kind="ai">
<h3>Accelerated Network SoC – CNN Contributions</h3>
<p><strong>Python | Deep Learning | CNNs</strong></p>
<p>
            Contributions to a collaborative deep learning project focused on
            CNN training workflows, dataset preprocessing, and performance evaluation.
        </p>
<p><strong>Key Learning Outcomes:</strong> Model training pipelines,
            experimental evaluation, teamwork.</p>
<a class="link" href="https://github.com/Doniaa00/accelerated_network_SoC-Contributions" rel="noopener" target="_blank">
            View GitHub Repository →
        </a>
</article></div></section><section id="experience"><div class="sectionhead"><div><span class="eyebrow">02 / EXPERIENCE</span><h2>Building in industry.</h2></div></div><div class="experience"><article><span class="eyebrow">JUN – AUG 2026</span><h3>AI Intern <span> / VERMEG</span></h3><p>DocuMind — deterministic matching and merge pipeline for an AI-assisted enterprise documentation platform.</p><ul><li>Developed PDF/ZIP exports and an in-app guide panel with WYSIWYG style preservation.</li><li>Fixed two production bugs involving PDF ordering and older records.</li></ul></article><article><span class="eyebrow">JUN – JUL 2025</span><h3>IT & Systems Intern <span> / STUDI International</span></h3><p>Deployed production network infrastructure and Active Directory for 50+ users, with Windows Server 2019, VMware ESXi / Hyper-V and a pfSense DMZ.</p></article></div></section><section id="skills"><div class="sectionhead"><div><span class="eyebrow">03 / TECHNICAL TOOLKIT</span><h2>Skills across the stack.</h2></div></div><div class="skill-grid"><article><h3>Machine learning</h3><p>PyTorch · TensorFlow · Keras · Scikit-learn · XGBoost · LightGBM · CNNs · SVM · OpenCV · NLP</p></article><article><h3>Audio & evaluation</h3><p>Log-Mel · MFCC · EER · ROC-AUC · Calibration · Cross-dataset evaluation</p></article><article><h3>Security & infrastructure</h3><p>pfSense · DMZ · VLANs · Active Directory · Network security · Fraud detection</p></article><article><h3>MLOps & cloud</h3><p>Weights & Biases · Colab · pytest · Git · GitHub Actions · Linux · AWS S3 / Lambda</p></article><article><h3>Data & backend</h3><p>Python · Pandas · NumPy · SQL · MySQL · SQLite · ETL · Flask · REST · Java · Spring Boot · PHP · C</p></article><article><h3>Software & collaboration</h3><p>HTML · CSS · JavaScript · ER modeling · VS Code · Figma · Leadership · Communication</p></article></div></section><section id="education"><div class="sectionhead"><div><span class="eyebrow">04 / EDUCATION</span><h2>Academic foundation.</h2></div></div><div class="experience"><article><span class="eyebrow">SEP 2024 – JUN 2027 (EXPECTED)</span><h3>Bachelor’s in Software Engineering</h3><p><a href="https://mustuniversity.tn/">MUST University ↗</a> · GPA 3.82/4.00 · Top of class</p><p>Machine Learning, AI, Computer Vision, Network Security, AWS Cloud Computing.</p></article><article><span class="eyebrow">2024</span><h3>Baccalaureate in Experimental Sciences</h3><p>Lycée Mourouj 1 · 12.07/20</p></article></div></section><section id="achievements"><div class="sectionhead"><div><span class="eyebrow">05 / CONTINUOUS LEARNING</span><h2>Certifications & achievements.</h2></div></div><div class="skill-grid"><article><h3>IBM AI Engineering</h3><p>Professional Certificate · In progress (6/13 courses)</p><p>Advanced Deep Learning Specialist badge</p></article><article><h3>Deep Learning Foundations</h3><p>NVIDIA · 2026</p></article><article><h3>AWS Machine Learning Foundations</h3><p>AWS · 2026</p></article><article><h3>Computer Vision</h3><p>IBM / Coursera · 2025</p></article><article><h3>Google IT Support</h3><p>Professional Certificate · 2025</p></article><article><h3>Dean’s List Honors</h3><p>2024–2025 · Academic excellence</p><p>University social activities participation · 2024</p></article></div><details><summary>Additional credentials and verification links</summary><ul class="certlist"><li><a href="https://www.coursera.org/account/accomplishments/verify/L1TGUDVDTFZ8" target="_blank" rel="noopener">Python for Data Science, AI &amp; Development ↗</a></li><li><a href="https://www.coursera.org/account/accomplishments/verify/7ZIE91RMUU3N" target="_blank" rel="noopener">Crash Course on Python ↗</a></li><li><a href="https://www.coursera.org/account/accomplishments/verify/B8WS9SMONGY8" target="_blank" rel="noopener">C for Everyone: Programming Fundamentals ↗</a></li><li><a href="https://www.credly.com/badges/a6498898-dd9f-4447-81a7-ff4da4fea1f3/public_url" target="_blank" rel="noopener">Java Programming ↗</a></li><li><a href="https://www.coursera.org/account/accomplishments/verify/419D5S31AZJV" target="_blank" rel="noopener">Introduction to Relational Databases (RDBMS) ↗</a></li><li><a href="https://www.coursera.org/account/accomplishments/verify/BA5CXR8J7EA3" target="_blank" rel="noopener">SQL: A Practical Introduction for Querying Databases ↗</a></li><li><a href="https://www.coursera.org/account/accomplishments/verify/2HNVFKOTURF3" target="_blank" rel="noopener">Introduction to TCP/IP ↗</a></li><li><a href="https://www.coursera.org/account/accomplishments/specialization/KIAF1L037LXY" target="_blank" rel="noopener">Google IT Support Specialization ↗</a></li><li><a href="https://www.coursera.org/account/accomplishments/specialization/73W6K88QS845" target="_blank" rel="noopener">Leading People and Teams Specialization ↗</a></li><li><a href="https://www.coursera.org/account/accomplishments/specialization/FOVILHJVB34I" target="_blank" rel="noopener">Google Project Management Professional Certificate ↗</a></li><li><a href="https://www.coursera.org/account/accomplishments/verify/5BU2VU65QRJZ" target="_blank" rel="noopener">Introduction to Psychology ↗</a></li><li><a href="https://www.coursera.org/account/accomplishments/specialization/6NGRMQRQ96OZ" target="_blank" rel="noopener">Mental Health Care Fundamentals Specialization ↗</a></li><li><a href="https://www.coursera.org/account/accomplishments/verify/CZVJSYJXFRT8" target="_blank" rel="noopener">The Science of Well-Being ↗</a></li><li><a href="https://www.coursera.org/account/accomplishments/verify/UHW5AO7BRE99" target="_blank" rel="noopener">Positive Psychiatry and Mental Health ↗</a></li><li><a href="https://www.coursera.org/account/accomplishments/specialization/96I7NK15GSST" target="_blank" rel="noopener">Professional Skills for the Workplace Specialization ↗</a></li><li><a href="https://www.coursera.org/account/accomplishments/specialization/8A132XOEK85F" target="_blank" rel="noopener">Psychology of Anxiety, Mood, Substance Use, and Addictive Behaviors Specialization ↗</a></li></ul></details></section><section id="contact" class="contact"><span class="eyebrow">06 / GET IN TOUCH</span><h2>Let's build something meaningful.</h2><p>Open to PFE internships and junior AI/ML opportunities from February 2027.</p><div class="actions"><a class="primary" href="mailto:donia.mabrouk@outlook.com">Email me ↗</a><a class="secondary" href="https://www.linkedin.com/in/donia-mabrouk-19030932a/">Connect on LinkedIn ↗</a></div><p>Arabic (native) · English and French (fluent) · Italian (basic)</p></section><section id="request-services"><div class="sectionhead"><div><span class="eyebrow">07 / COLLABORATION</span><h2>Request a service.</h2></div><p>Tell me about your project or opportunity.</p></div><p id="form-note">Server-side validation prepares an email draft. Nothing is sent automatically.</p><noscript><p>JavaScript is disabled. <a href="mailto:donia.mabrouk@outlook.com">Email Donia directly</a>.</p></noscript><?php if ($errors): ?><div class="feedback" role="alert"><strong>Please correct your request.</strong><ul><?php foreach ($errors as $error): ?><li><?= e($error) ?></li><?php endforeach; ?></ul></div><?php elseif ($draft): ?><div class="feedback" role="status">Request validated. Nothing has been sent yet. <a class="link" href="<?= e($draft) ?>">Open email draft ↗</a></div><?php endif; ?><form action="portfolio.php#request-services" data-mode="php" id="service-form" method="post">
<!-- Fieldset 1: Personal Information -->
<fieldset>
<legend>Your Information</legend>
<div>
<label for="full-name">Full Name:</label>
<input id="full-name" maxlength="200" name="full_name" placeholder="Enter your full name" required="" type="text" value="<?= e($values["full_name"]) ?>"/>
</div>
<div>
<label for="email">Email Address:</label>
<input id="email" maxlength="200" name="email" placeholder="example@email.com" required="" type="email" value="<?= e($values["email"]) ?>"/>
</div>
<div>
<label for="phone">Phone Number:</label>
<input id="phone" maxlength="200" name="phone" placeholder="+xxx XX XXX XXX" type="tel" value="<?= e($values["phone"]) ?>"/>
</div>
<div>
<label for="company">Company (Optional):</label>
<input id="company" maxlength="200" name="company" placeholder="Your company name" type="text" value="<?= e($values["company"]) ?>"/>
</div>
</fieldset>
<!-- Fieldset 2: Project Details -->
<fieldset>
<legend>Project Details</legend>
<div>
<label for="service-type">Type of Service Needed:</label>
<select id="service-type" name="service_type" required="">
<option <?= $values["service_type"] === "" ? "selected" : "" ?> disabled="" value="">Select a service type</option>
<optgroup label="Development Services">
<option <?= $values["service_type"] === "web-dev" ? "selected" : "" ?> value="web-dev">Web Application Development</option>
<option <?= $values["service_type"] === "database" ? "selected" : "" ?> value="database">Database Design &amp; Implementation</option>
<option <?= $values["service_type"] === "desktop" ? "selected" : "" ?> value="desktop">Desktop Software Development</option>
<option <?= $values["service_type"] === "mobile" ? "selected" : "" ?> value="mobile">Mobile App Development</option>
</optgroup>
<optgroup label="AI &amp; Data Services">
<option <?= $values["service_type"] === "ml-model" ? "selected" : "" ?> value="ml-model">Machine Learning Model Development</option>
<option <?= $values["service_type"] === "data-analysis" ? "selected" : "" ?> value="data-analysis">Data Analysis &amp; Visualization</option>
<option <?= $values["service_type"] === "ai-integration" ? "selected" : "" ?> value="ai-integration">AI Integration into Existing Systems</option>
</optgroup>
<optgroup label="Consultation &amp; Other">
<option <?= $values["service_type"] === "consultation" ? "selected" : "" ?> value="consultation">Technical Consultation</option>
<option <?= $values["service_type"] === "code-review" ? "selected" : "" ?> value="code-review">Code Review &amp; Optimization</option>
<option <?= $values["service_type"] === "other" ? "selected" : "" ?> value="other">Other Service</option>
</optgroup>
</select>
</div>
<div>
<label for="timeline">Preferred Timeline:</label>
<select id="timeline" name="timeline" required="">
<option <?= $values["timeline"] === "" ? "selected" : "" ?> disabled="" value="">Select your timeline</option>
<option <?= $values["timeline"] === "urgent" ? "selected" : "" ?> value="urgent">Urgent (Within 2 weeks)</option>
<option <?= $values["timeline"] === "1-month" ? "selected" : "" ?> value="1-month">1 Month</option>
<option <?= $values["timeline"] === "1-3-months" ? "selected" : "" ?> value="1-3-months">1-3 Months</option>
<option <?= $values["timeline"] === "3-6-months" ? "selected" : "" ?> value="3-6-months">3-6 Months</option>
<option <?= $values["timeline"] === "flexible" ? "selected" : "" ?> value="flexible">Flexible / No specific deadline</option>
</select>
</div>
<div>
<label for="budget">Project Budget Range:</label>
<select id="budget" name="budget">
<option <?= $values["budget"] === "" ? "selected" : "" ?> value="">Select a budget range</option>
<option <?= $values["budget"] === "under-500" ? "selected" : "" ?> value="under-500">Under $500</option>
<option <?= $values["budget"] === "500-2000" ? "selected" : "" ?> value="500-2000">$500 - $2,000</option>
<option <?= $values["budget"] === "2000-5000" ? "selected" : "" ?> value="2000-5000">$2,000 - $5,000</option>
<option <?= $values["budget"] === "5000-plus" ? "selected" : "" ?> value="5000-plus">$5,000+</option>
<option <?= $values["budget"] === "negotiable" ? "selected" : "" ?> value="negotiable">To be negotiated</option>
</select>
</div>
<div>
<label for="project-desc">Project Description:</label>
<textarea id="project-desc" maxlength="2000" name="project_description" placeholder="Please describe your project in detail, including:
- Project goals and objectives
- Target audience/users
- Specific features/functionality needed
- Any existing technologies or platforms you're using
- Technical constraints or requirements" required="" rows="6"><?= e($values["project_description"]) ?></textarea>
</div>
<div>
<label for="additional-info">Additional Information:</label>
<textarea id="additional-info" maxlength="2000" name="additional_info" placeholder="Any other details, constraints, deadlines, or special requests..." rows="4"><?= e($values["additional_info"]) ?></textarea>
</div>
</fieldset>
<!-- Submit Button -->
<div>
<button type="submit">Validate &amp; prepare request</button>
</div>
</form><div id="form-status" role="status" aria-live="polite"></div></section></main><footer class="wrap footer"><span>© <span id="year">2026</span> Donia Mabrouk</span><a href="#top">Back to top ↑</a></footer><button id="backtop" hidden aria-label="Back to top">↑</button></body></html>