// SYNTHETIC evaluation data. Every resume and job description below was written for this evaluation;
// the people and companies are fictional. Resume i is written to fit job i; the "poor" pair for resume i
// uses a job from a clearly different track (see POOR_PAIRS).

export interface Doc { id: string; role: string; text: string }

export const RESUMES: Doc[] = [
  {
    id: 'r-frontend',
    role: 'Frontend Developer',
    text: `Meera Iyer
meera.iyer@example.com | github.com/meera-demo
SUMMARY
Frontend developer with 3 years building accessible React interfaces for fintech dashboards.
EXPERIENCE
Frontend Engineer, Paywise | 2022 - Present
- Built a component library in React and TypeScript used across 4 product teams
- Cut bundle size by 38% with Vite code splitting and lazy-loaded routes
- Raised Lighthouse accessibility score from 72 to 98 by fixing ARIA roles and focus order
- Wrote unit tests with Jest and React Testing Library, and Playwright end-to-end tests
PROJECTS
Budget Buddy - personal finance PWA with Next.js, Tailwind CSS and Chart.js
SKILLS
JavaScript, TypeScript, React, Next.js, Redux, HTML, CSS, Tailwind CSS, Figma, Jest, Playwright, Git
EDUCATION
B.E. Computer Engineering, 2021`,
  },
  {
    id: 'r-java-backend',
    role: 'Backend Developer (Java)',
    text: `Rohan Kulkarni
rohan.k@example.com
SUMMARY
Backend engineer focused on Java microservices for high-volume payment systems.
EXPERIENCE
Software Engineer II, LedgerLine | 2021 - Present
- Designed 12 Spring Boot microservices handling 4 million transactions a day
- Moved inter-service events to Apache Kafka, cutting settlement lag from 15 minutes to 40 seconds
- Tuned PostgreSQL queries and added Redis caching, reducing p99 latency by 55%
- Containerised services with Docker and deployed to Kubernetes on AWS
- Wrote JUnit and Mockito tests, keeping coverage above 85%
SKILLS
Java, Spring Boot, Hibernate, JPA, REST APIs, Kafka, PostgreSQL, MySQL, Redis, Docker, Kubernetes, AWS, Maven, Git
EDUCATION
B.Tech Information Technology, 2020`,
  },
  {
    id: 'r-data-analyst',
    role: 'Data Analyst',
    text: `Sana Qureshi
sana.q@example.com | linkedin.com/in/sana-demo
SUMMARY
Data analyst who turns sales and marketing data into decisions.
EXPERIENCE
Data Analyst, BrightCart Retail | 2022 - Present
- Built Power BI dashboards tracking 40 KPIs for 300 stores, used weekly by regional managers
- Wrote SQL queries on a 2 TB sales warehouse to analyse promotions, finding a 9% margin leak
- Automated weekly Excel reports with Power Query, saving 6 hours a week
- Ran A/B tests on email campaigns and presented results to marketing leadership
Analyst Intern, InsightWorks | 2021
- Cleaned survey data in Python with Pandas and visualised trends in Tableau
SKILLS
SQL, Excel, Power BI, Tableau, Python, Pandas, Statistics, Data Visualization, DAX
EDUCATION
B.Com (Honours), Economics minor, 2021`,
  },
  {
    id: 'r-data-scientist',
    role: 'Data Scientist',
    text: `Kabir Sethi
kabir.sethi@example.com
SUMMARY
Data scientist with an MSc in Statistics and 2 years of applied machine learning in insurance.
EXPERIENCE
Data Scientist, SecureLife Insurance | 2023 - Present
- Built a gradient boosting churn model with XGBoost that lifted retention campaign ROI by 22%
- Engineered 150 features from policy and claims data in Python, Pandas and SQL
- Designed hypothesis tests and A/B experiments for pricing changes
- Explained model drivers to underwriters with SHAP plots and Matplotlib dashboards
PROJECTS
Claims fraud detection with scikit-learn and anomaly detection on 1 million claims
SKILLS
Python, R, SQL, Pandas, NumPy, Scikit-learn, XGBoost, Statistics, Machine Learning, Jupyter, Matplotlib, Seaborn
EDUCATION
MSc Statistics, 2022`,
  },
  {
    id: 'r-ml-engineer',
    role: 'Machine Learning Engineer',
    text: `Ananya Rao
ananya.rao@example.com | github.com/ananya-demo
SUMMARY
ML engineer who ships deep learning models to production.
EXPERIENCE
Machine Learning Engineer, VisionGrid | 2022 - Present
- Trained PyTorch object detection models for shelf monitoring, improving mAP from 0.61 to 0.78
- Exported models to ONNX and served them with FastAPI on Kubernetes at 200 requests per second
- Built MLOps pipelines with MLflow tracking and automated retraining on new labelled data
- Fine-tuned Hugging Face transformers for product title classification
SKILLS
Python, PyTorch, TensorFlow, Deep Learning, Computer Vision, NLP, Hugging Face, ONNX, MLflow, Docker, Kubernetes, FastAPI, SQL
EDUCATION
M.Tech Artificial Intelligence, 2022`,
  },
  {
    id: 'r-devops',
    role: 'DevOps Engineer',
    text: `Vikram Desai
vikram.d@example.com
SUMMARY
DevOps engineer automating cloud infrastructure and delivery pipelines.
EXPERIENCE
DevOps Engineer, CloudNest | 2021 - Present
- Managed 60 AWS accounts with Terraform modules and GitOps reviews
- Built Jenkins and GitHub Actions CI/CD pipelines that cut release time from 2 days to 45 minutes
- Migrated 30 services from VMs to Kubernetes with Helm charts
- Set up Prometheus and Grafana monitoring with alerting, reducing incident detection time by 70%
- Wrote Bash and Python automation for Linux server patching
SKILLS
Linux, AWS, Terraform, Ansible, Docker, Kubernetes, Helm, Jenkins, GitHub Actions, Prometheus, Grafana, Bash, Python, Git
EDUCATION
B.E. Electronics, 2019`,
  },
  {
    id: 'r-android',
    role: 'Android Developer',
    text: `Farah Khan
farah.khan@example.com | github.com/farah-demo
SUMMARY
Android developer building fast, well-tested Kotlin apps.
EXPERIENCE
Android Developer, RideOn Mobility | 2022 - Present
- Rebuilt the rider app UI in Jetpack Compose, cutting crash rate from 1.2% to 0.3%
- Implemented offline trip history with Room and background sync with WorkManager
- Integrated REST APIs with Retrofit and Kotlin coroutines following MVVM
- Shipped 18 releases to the Google Play Store for 500,000 monthly users
SKILLS
Kotlin, Java, Android, Jetpack Compose, MVVM, Coroutines, Room, Retrofit, Firebase, Android Studio, Git, JUnit
EDUCATION
B.Tech Computer Science, 2022`,
  },
  {
    id: 'r-qa',
    role: 'QA Automation Engineer',
    text: `Neha Joshi
neha.joshi@example.com
SUMMARY
QA engineer who builds reliable automated test suites.
EXPERIENCE
QA Automation Engineer, ShopSphere | 2021 - Present
- Automated 900 regression test cases with Selenium WebDriver and TestNG in Java
- Built API test suites with Postman and REST Assured covering 120 endpoints
- Added Playwright smoke tests to the CI pipeline, catching 30 release-blocking bugs in a year
- Wrote test plans and tracked defects in Jira for 3 scrum teams
SKILLS
Manual Testing, Test Automation, Selenium, TestNG, Java, Python, Postman, REST Assured, Playwright, Jira, SQL, Regression Testing
CERTIFICATIONS
ISTQB Foundation Level`,
  },
  {
    id: 'r-security',
    role: 'Cybersecurity Analyst',
    text: `Arif Hussain
arif.h@example.com
SUMMARY
Security analyst with SOC and vulnerability management experience.
EXPERIENCE
SOC Analyst, ShieldOps | 2022 - Present
- Triaged 150 SIEM alerts a day in Splunk and escalated confirmed incidents
- Led incident response for a phishing campaign, containing it within 2 hours
- Ran monthly vulnerability scans with Nessus and Nmap and tracked fixes to closure
- Tested web apps against the OWASP Top 10 using Burp Suite
SKILLS
Network Security, SIEM, Splunk, Incident Response, Vulnerability Assessment, Wireshark, Nmap, Burp Suite, Linux, Python, Firewalls
CERTIFICATIONS
CompTIA Security+, CEH`,
  },
  {
    id: 'r-uiux',
    role: 'UI/UX Designer',
    text: `Isha Malhotra
isha.m@example.com | portfolio: isha-designs.example.com
SUMMARY
Product designer who pairs user research with clean, accessible interfaces.
EXPERIENCE
UI/UX Designer, Learnly EdTech | 2021 - Present
- Ran 40 user interviews and usability tests that reshaped the course checkout flow
- Designed wireframes and high-fidelity prototypes in Figma for web and mobile
- Built a design system of 120 components with the frontend team
- Increased course sign-up conversion by 17% after redesigning onboarding
SKILLS
Figma, Adobe XD, User Research, Wireframing, Prototyping, Usability Testing, Design Systems, Interaction Design, Visual Design, Accessibility
EDUCATION
B.Des Communication Design, 2020`,
  },
];

export const JOBS: Doc[] = [
  {
    id: 'j-frontend',
    role: 'Frontend Developer',
    text: `Frontend Developer - Orbit Analytics (fictional)
What you'll do
- Build responsive, accessible UI in React and TypeScript
- Turn Figma designs into reusable components
- Improve web performance and Core Web Vitals
Requirements
- 2+ years with React, TypeScript, HTML and CSS
- Experience with state management such as Redux
- Unit testing with Jest and React Testing Library
Nice to have
- Next.js, Tailwind CSS, Playwright`,
  },
  {
    id: 'j-java-backend',
    role: 'Backend Developer (Java)',
    text: `Java Backend Engineer - Finverse (fictional)
Responsibilities
- Design and build Spring Boot microservices and REST APIs
- Own data models in PostgreSQL and caching with Redis
- Build event-driven flows with Kafka
Requirements
- 3+ years of Java and Spring Boot
- Strong SQL, Hibernate/JPA
- Docker and Kubernetes in production
- JUnit testing
Preferred
- AWS, Maven or Gradle, system design experience`,
  },
  {
    id: 'j-data-analyst',
    role: 'Data Analyst',
    text: `Data Analyst - FreshBasket (fictional)
About the role
Help category and marketing teams make decisions with data.
Requirements
- Advanced SQL and Excel
- Dashboards in Power BI or Tableau
- Comfort with statistics and A/B test analysis
- Clear communication with non-technical stakeholders
Nice to have
- Python with Pandas
- DAX and Power Query`,
  },
  {
    id: 'j-data-scientist',
    role: 'Data Scientist',
    text: `Data Scientist - Medilytics (fictional)
What you'll do
- Build predictive models for patient readmission and claims
- Run experiments and hypothesis tests with product teams
- Communicate findings with clear visualisations
Requirements
- Python, Pandas, NumPy and scikit-learn
- Solid statistics and machine learning fundamentals
- SQL
Nice to have
- XGBoost or LightGBM, R, deep learning experience`,
  },
  {
    id: 'j-ml-engineer',
    role: 'Machine Learning Engineer',
    text: `Machine Learning Engineer - Perceptive AI (fictional)
Responsibilities
- Train and deploy deep learning models for computer vision and NLP
- Build training pipelines and model serving infrastructure
- Monitor models in production
Requirements
- Python and PyTorch or TensorFlow
- Model deployment with Docker and Kubernetes
- MLOps tools such as MLflow
Nice to have
- ONNX, Hugging Face, FastAPI, AWS SageMaker`,
  },
  {
    id: 'j-devops',
    role: 'DevOps Engineer',
    text: `DevOps Engineer - Stackfield (fictional)
What you'll do
- Run our AWS infrastructure as code with Terraform
- Maintain CI/CD pipelines and Kubernetes clusters
- Improve monitoring and on-call tooling
Requirements
- Linux administration and Bash scripting
- Docker, Kubernetes and Helm
- Terraform and AWS
- CI/CD with Jenkins or GitHub Actions
Nice to have
- Prometheus, Grafana, Ansible, Python`,
  },
  {
    id: 'j-android',
    role: 'Android Developer',
    text: `Android Engineer - Tiffin Express (fictional)
Responsibilities
- Build features for our Android app used by 1 million customers
- Write clean, testable Kotlin code with Jetpack Compose
Requirements
- Kotlin and Android SDK
- Jetpack Compose, MVVM, coroutines
- REST APIs with Retrofit, local storage with Room
Good to have
- Firebase, unit tests with JUnit, Play Store release experience`,
  },
  {
    id: 'j-qa',
    role: 'QA Automation Engineer',
    text: `QA Automation Engineer - TravelMint (fictional)
What you'll do
- Design test plans and automate regression suites
- Test REST APIs and web flows before every release
Requirements
- Selenium or Playwright automation
- Java or Python for test code
- API testing with Postman or REST Assured
- Bug tracking in Jira
Nice to have
- TestNG, CI/CD integration, ISTQB certification`,
  },
  {
    id: 'j-security',
    role: 'Cybersecurity Analyst',
    text: `Security Operations Analyst - Fortline Bank (fictional)
Responsibilities
- Monitor and triage alerts in our SIEM
- Respond to and document security incidents
- Run vulnerability assessments and track remediation
Requirements
- Network security fundamentals and Linux
- SIEM tools such as Splunk
- Incident response experience
Preferred
- Wireshark, Burp Suite, OWASP, CompTIA Security+ or CEH`,
  },
  {
    id: 'j-uiux',
    role: 'UI/UX Designer',
    text: `Product Designer (UI/UX) - Habitly (fictional)
What you'll do
- Lead user research and usability testing
- Design wireframes, prototypes and polished UI in Figma
- Grow and maintain our design system
Requirements
- Portfolio showing UX process and visual design
- Figma, prototyping and interaction design
Nice to have
- Accessibility knowledge, Adobe XD, basic HTML and CSS`,
  },
];

// Poor pairs: each resume against a job from a clearly different track.
export const POOR_PAIRS: Array<[string, string]> = [
  ['r-frontend', 'j-security'],
  ['r-java-backend', 'j-uiux'],
  ['r-data-analyst', 'j-android'],
  ['r-data-scientist', 'j-devops'],
  ['r-ml-engineer', 'j-qa'],
  ['r-devops', 'j-data-analyst'],
  ['r-android', 'j-data-scientist'],
  ['r-qa', 'j-uiux'],
  ['r-security', 'j-frontend'],
  ['r-uiux', 'j-java-backend'],
];
