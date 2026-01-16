# Models Directory (Deprecated)

This directory previously contained Mongoose models for MongoDB integration.

## Current Architecture

The application now uses **MySQL** with the MySQL Storage Layer located in `data/storage.js`:

- **ProductStorage** - Product management
- **CropListingStorage** - Crop listings and sales
- **LivestockStorage** - Livestock listings
- **UserStorage** - User accounts and authentication
- **GovtSchemeStorage** - Government schemes
- **JobPostingStorage** - Job postings
- **And more...**

All database operations are handled through these storage classes in `data/storage.js`, which provides a clean abstraction over MySQL queries.

## Database Configuration

MySQL connection is configured in `config/database.js` with:
- Automatic table creation on startup
- Connection pooling for performance
- Proper error handling and reconnection logic

For more details, see `config/database.js` and `data/storage.js`.
