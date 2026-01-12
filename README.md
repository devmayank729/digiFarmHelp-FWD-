# DigiFarmHelp - Agricultural Technology Platform

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.x-blue.svg)](https://expressjs.com/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0+-orange.svg)](https://mysql.com/)
[![WeatherAPI](https://img.shields.io/badge/WeatherAPI.com-Integrated-blue.svg)](https://weatherapi.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A comprehensive agricultural technology platform designed to empower farmers with modern digital tools for better farming decisions, marketplace access, and community support.

## 🌾 Overview

DigiFarmHelp is a full-stack web application that serves as a one-stop solution for farmers, providing:

- **Real-time Weather & Advisory System** with location-based forecasts
- **Digital Marketplace** for buying/selling crops, livestock, and agricultural products
- **Labour Management System** for hiring agricultural workers
- **IoT Device Integration** for smart farming
- **Government Scheme Information** and application tracking
- **KCC (Kisan Credit Card) Application Management**
- **Admin Dashboard** for platform management

## 🚀 Features

### 🌤️ Weather & Advisory System
- **Geolocation-based Weather**: Automatically detects user's location for accurate weather data
- **WeatherAPI.com Integration**: Real-time weather data with 7-day forecasts
- **Smart Advisories**: AI-generated farming recommendations based on weather conditions
- **Fallback System**: Graceful degradation to default location (Bengaluru) when geolocation fails
- **Manual Location Input**: Users can manually enter city names

### 🛒 Digital Marketplace
- **Multi-category Marketplace**: Crops, livestock, products, and services
- **Advanced Search & Filtering**: Find products by category, location, and price
- **Seller/Buyer Roles**: Separate interfaces for different user types
- **Product Listings**: Detailed product information with images and pricing
- **Transaction Management**: Secure buying/selling process

### 👥 Labour Management
- **Job Posting System**: Farmers can post agricultural job requirements
- **Worker Registration**: Labour agencies and individual workers can register
- **Skill-based Matching**: Connect farmers with qualified workers
- **Agency Management**: Labour agencies can manage their workforce

### 🤖 IoT Integration
- **Device Registration**: Register and manage IoT devices
- **Remote Monitoring**: Monitor farm conditions through connected devices
- **Automated Controls**: Remote pump and irrigation control
- **Data Analytics**: Historical data analysis for farming insights

### 📋 Government Schemes & KCC
- **Scheme Information**: Comprehensive database of government agricultural schemes
- **KCC Application Tracking**: End-to-end KCC application management
- **Document Management**: Secure document upload and verification
- **Status Tracking**: Real-time application status updates

### 👨‍💼 Admin Dashboard
- **User Management**: Manage farmers, sellers, and labour agencies
- **Content Moderation**: Approve/reject marketplace listings and services
- **Analytics Dashboard**: Platform usage statistics and insights
- **System Configuration**: Manage categories, locations, and settings

## 🏗️ Architecture

### Technology Stack

#### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js 4.x
- **Database**: MySQL 8.0+
- **Authentication**: Session-based with bcryptjs
- **Template Engine**: EJS
- **File Upload**: Multer
- **API Integration**: WeatherAPI.com, Axios for HTTP requests

#### Frontend
- **HTML5/CSS3**: Responsive design with custom styling
- **JavaScript (ES6+)**: Vanilla JavaScript with modern features
- **Font Awesome**: Icon library for UI elements
- **Geolocation API**: Browser-based location detection

#### Database Schema
- **Users**: Authentication and profile management
- **Products**: Marketplace items and listings
- **Services**: Agricultural services and consulting
- **Labour**: Job postings and worker profiles
- **IoT Devices**: Connected device management
- **KCC Applications**: Credit card application tracking
- **Government Schemes**: Scheme information and applications

### Project Structure

```
digifarmhelp/
├── app.js                 # Main application entry point
├── package.json           # Dependencies and scripts
├── weather-api.js         # WeatherAPI.com client
├── config/
│   └── database.js        # Database configuration
├── data/
│   ├── storage.js         # Data access layer
│   ├── storage.mongodb.js # MongoDB storage (legacy)
│   └── *.json            # Static data files
├── middlewares/
│   └── auth.js           # Authentication middleware
├── models/               # Database models
├── public/               # Static assets
│   ├── css/
│   ├── js/
│   └── html/
├── routes/               # API routes
├── scripts/              # Database setup and utilities
└── views/                # EJS templates
```

## 🔧 Installation & Setup

### Prerequisites

- **Node.js** 18.0 or higher
- **MySQL** 8.0 or higher
- **Git** for version control

### Database Setup

1. **Install MySQL Server**
   ```bash
   # Windows: Download from mysql.com
   # macOS: brew install mysql
   # Linux: sudo apt install mysql-server
   ```

2. **Create Database**
   ```sql
   CREATE DATABASE digifarmhelp;
   CREATE USER 'digifarm'@'localhost' IDENTIFIED BY 'your_password';
   GRANT ALL PRIVILEGES ON digifarmhelp.* TO 'digifarm'@'localhost';
   FLUSH PRIVILEGES;
   ```

### Application Setup

1. **Clone Repository**
   ```bash
   git clone <repository-url>
   cd digifarmhelp
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   Create `.env` file in root directory:
   ```env
   # Database Configuration
   DB_HOST=localhost
   DB_USER=digifarm
   DB_PASSWORD=your_password
   DB_NAME=digifarmhelp

   # MongoDB (Legacy - Optional)
   MONGODB_URI=mongodb://localhost:27017/digifarmhelp

   # Weather API
   WEATHER_API_KEY=your_weatherapi_key

   # Session Security
   SESSION_SECRET=your_secure_session_secret

   # Server Configuration
   PORT=3500
   ```

4. **Database Initialization**
   ```bash
   # Initialize database tables
   npm run init-db

   # Populate sample data
   npm run seed
   ```

5. **Start Application**
   ```bash
   # Development mode
   npm run dev

   # Production mode
   npm start
   ```

6. **Access Application**
   - Open browser: `http://localhost:3500`
   - Default admin: `admin@digifarmhelp.com` / `admin123`
   - Demo farmer: `demo@gmail.com` / `demo123`

## 📖 API Documentation

### Weather API

#### Get Current Weather
```http
GET /weather/api/data?q=12.97,77.59
GET /weather/api/data?city=Bangalore
```

**Response:**
```json
{
  "weatherData": {
    "temperature": 25,
    "humidity": 65,
    "rainfall": 0,
    "windSpeed": 12,
    "condition": "Partly Cloudy",
    "region": "Bangalore, Karnataka"
  },
  "advisories": [...]
}
```

### Marketplace API

#### Get Products
```http
GET /marketplace/api/products?category=crops&limit=20
```

#### Create Product Listing
```http
POST /marketplace/api/products
Content-Type: application/json

{
  "name": "Organic Tomatoes",
  "category": "crops",
  "price": 50,
  "quantity": 100,
  "description": "Fresh organic tomatoes"
}
```

### Authentication API

#### User Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "farmer@example.com",
  "password": "password123"
}
```

## 🔐 Security Features

- **Password Hashing**: bcryptjs for secure password storage
- **Session Management**: Secure session handling with expiration
- **Input Validation**: Server-side validation for all user inputs
- **SQL Injection Protection**: Parameterized queries
- **XSS Protection**: Input sanitization and CSP headers
- **Rate Limiting**: API rate limiting for abuse prevention

## 🌐 Deployment

### Production Environment Setup

1. **Environment Variables**
   ```env
   NODE_ENV=production
   SESSION_SECRET=your_production_secret
   WEATHER_API_KEY=your_production_api_key
   ```

2. **SSL Configuration**
   ```javascript
   // In app.js
   const https = require('https');
   const fs = require('fs');

   const options = {
     key: fs.readFileSync('path/to/private-key.pem'),
     cert: fs.readFileSync('path/to/certificate.pem')
   };

   https.createServer(options, app).listen(443);
   ```

3. **Process Management**
   ```bash
   # Using PM2
   npm install -g pm2
   pm2 start app.js --name digifarmhelp
   pm2 startup
   pm2 save
   ```

4. **Database Optimization**
   ```sql
   -- Create indexes for better performance
   CREATE INDEX idx_products_category ON products(category);
   CREATE INDEX idx_users_email ON users(email);
   CREATE INDEX idx_weather_location ON weather_data(location);
   ```

## 🧪 Testing

### Running Tests
```bash
# Unit tests
npm test

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e
```

### Test Coverage
```bash
npm run coverage
```

## 📊 Monitoring & Analytics

### Application Metrics
- **User Registration Trends**
- **Marketplace Transaction Volume**
- **Weather API Usage Statistics**
- **Geolocation Success Rates**
- **Error Rates and Performance**

### Database Monitoring
- **Query Performance**
- **Connection Pool Status**
- **Data Growth Trends**
- **Backup Status**

## 🤝 Contributing

### Development Workflow

1. **Fork Repository**
2. **Create Feature Branch**
   ```bash
   git checkout -b feature/new-feature
   ```
3. **Code Standards**
   - Follow ESLint configuration
   - Write comprehensive tests
   - Update documentation
4. **Commit Guidelines**
   ```bash
   git commit -m "feat: add new weather advisory system"
   ```
5. **Pull Request**
   - Provide detailed description
   - Reference related issues
   - Include screenshots for UI changes

### Code Style
```javascript
// Use async/await for asynchronous operations
async function getWeatherData(location) {
  try {
    const response = await weatherAPI.getCurrent(location);
    return processWeatherData(response);
  } catch (error) {
    console.error('Weather API Error:', error);
    throw error;
  }
}
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Support

### Documentation
- [API Documentation](./docs/api.md)
- [Deployment Guide](./docs/deployment.md)
- [Troubleshooting](./docs/troubleshooting.md)

### Community
- **Issues**: [GitHub Issues](https://github.com/your-repo/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-repo/discussions)
- **Email**: support@digifarmhelp.com

### Contact Information
- **Project Lead**: Mayank Kumar
- **Email**: mayank@example.com
- **LinkedIn**: [Your LinkedIn Profile]

## 🙏 Acknowledgments

- **WeatherAPI.com** for weather data services
- **Font Awesome** for icon library
- **Express.js Community** for framework support
- **MySQL Community** for database solutions

## 📈 Roadmap

### Version 2.0 (Q2 2026)
- [ ] Mobile application development
- [ ] Advanced analytics dashboard
- [ ] Multi-language support
- [ ] Offline functionality
- [ ] Integration with agricultural drones

### Version 1.5 (Q1 2026)
- [ ] Enhanced IoT device support
- [ ] Real-time chat system
- [ ] Advanced search algorithms
- [ ] Payment gateway integration
- [ ] SMS notification system

---

**Built with ❤️ for farmers, by developers who care about agriculture.**
