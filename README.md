# INDRA OS

<!-- Add your landing page image here -->

![Landing Page](assets/screenshots/landing-page.png)

## Overview

INDRA OS is a comprehensive Django-based operating system interface designed to provide a seamless user experience with advanced features and robust architecture.

## Features

- **Modern UI/UX**: Clean and intuitive interface built with responsive design principles
- **Robust Backend**: Django-powered backend with scalable architecture
- **Asset Management**: Organized media handling for logos, blueprints, documents, models, and UI components
- **Database Integration**: SQLite database with easy migration support
- **Static File Management**: Efficient handling of static assets and templates

## Tech Stack

- **Backend**: Django
- **Database**: SQLite3
- **Frontend**: HTML, CSS, JavaScript
- **Version Control**: Git

## Project Structure

```
INDRA OS/
├── core/                    # Django project core
│   ├── apps/               # Django applications
│   ├── config/             # Project configuration
│   ├── static/             # Static files
│   ├── templates/          # HTML templates
│   ├── db.sqlite3          # Database file
│   └── manage.py           # Django management script
├── assets/                 # Project assets
│   ├── LOGO.png
│   ├── blueprints/
│   ├── documents/
│   ├── models/
│   ├── ui/
│   └── videos/
├── .gitignore             # Git ignore file
└── README.md              # Project documentation
```

## Installation

### Prerequisites

- Python 3.x
- pip (Python package manager)
- Git

### Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd INDRA\ OS
   ```

2. **Create virtual environment**
   ```bash
   python -m venv venv
   ```

3. **Activate virtual environment**
   - Windows:
     ```bash
     venv\Scripts\activate
     ```
   - macOS/Linux:
     ```bash
     source venv/bin/activate
     ```

4. **Install dependencies**
   ```bash
   pip install -r core/requirements.txt
   ```

5. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env file with your configuration
   ```

6. **Run migrations**
   ```bash
   cd core
   python manage.py migrate
   ```

7. **Create superuser (optional)**
   ```bash
   python manage.py createsuperuser
   ```

8. **Start development server**
   ```bash
   python manage.py runserver
   ```

9. **Access the application**
   - Open browser and navigate to: `http://localhost:8000`

## Usage

- **Admin Panel**: Access at `http://localhost:8000/admin` (requires superuser credentials)
- **Main Application**: Available at `http://localhost:8000`

## Documentation

For detailed project documentation, refer to the following files:

- [PRD.md](PRD.md) - Product Requirements Document
- [TechSpec.md](TechSpec.md) - Technical Specifications
- [Design.md](Design.md) - Design Guidelines
- [Schema.md](Schema.md) - Database Schema
- [Implementation.md](Implementation.md) - Implementation Details
- [AiArchitecture.md](AiArchitecture.md) - AI Architecture
- [AppFlow.md](AppFlow.md) - Application Flow
- [Rules.md](Rules.md) - Project Rules and Guidelines
- [Memory.md](Memory.md) - Project Memory
- [CurrentTask.md](CurrentTask.md) - Current Task Tracking

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Contact

For questions or support, please contact the development team.

---

**Note**: This is a development environment. Ensure proper security configurations before deploying to production.