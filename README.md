# Community Matrimony - Searchable Database System

A community-controlled, searchable matrimony database system where users can add, manage, and browse profiles of unmarried individuals.

## Features

- ✅ User Authentication (Register/Login)
- ✅ Profile Management (Add, Edit, Delete)
- ✅ Search & Filter Profiles
- ✅ Image Upload Support
- ✅ Privacy Controls (Contact info visibility)
- ✅ Profile Ownership (Users can only edit/delete their own profiles)
- ✅ Responsive Design

## Tech Stack

- **Backend**: Node.js + Express
- **Database**: MongoDB
- **Authentication**: JWT
- **File Upload**: Multer
- **Frontend**: HTML, CSS, JavaScript (Vanilla)

## Installation

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or MongoDB Atlas)

### Setup Steps

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment Variables**
   
   Create a `.env` file in the root directory:
   ```
   MONGO_URI=mongodb://localhost:27017/community-matrimony
   JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
   PORT=5000
   ```

   For MongoDB Atlas, use:
   ```
   MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/community-matrimony
   ```

3. **Create Uploads Directory**
   ```bash
   mkdir uploads
   ```

4. **Start MongoDB** (if using local MongoDB)
   ```bash
   # On Windows
   mongod
   
   # On Mac/Linux
   sudo systemctl start mongod
   ```

5. **Run the Application**
   ```bash
   # Development mode (with auto-reload)
   npm run dev
   
   # Production mode
   npm start
   ```

6. **Access the Application**
   - Open your browser and go to: `http://localhost:5000`

## Project Structure

```
community-matrimony/
├── server.js                 # Main server file
├── package.json              # Dependencies
├── .env                      # Environment variables (create this)
├── models/
│   ├── User.js              # User model
│   └── Profile.js            # Profile model
├── routes/
│   ├── authRoutes.js        # Authentication routes
│   └── profileRoutes.js     # Profile management routes
├── middleware/
│   └── authMiddleware.js    # JWT authentication middleware
├── uploads/                 # Uploaded images (created automatically)
└── public/
    ├── index.html           # Frontend HTML
    ├── styles.css           # Styling
    └── app.js               # Frontend JavaScript
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (requires auth)

### Profiles
- `GET /api/profiles` - Get all profiles (with filters)
- `GET /api/profiles/:id` - Get single profile
- `POST /api/profiles` - Add new profile (requires auth)
- `PUT /api/profiles/:id` - Update profile (requires auth + ownership)
- `DELETE /api/profiles/:id` - Delete profile (requires auth + ownership)
- `DELETE /api/profiles/:id/photos/:photoIndex` - Delete photo (requires auth + ownership)

## Profile Fields

### Required Fields
- Full Name
- Gender
- Date of Birth
- Father Name
- Mother Name
- City
- State

### Optional Fields
- Height
- Education
- Occupation
- About
- Photos (up to 5)
- Contact Info (Phone, Email)

## Search Filters

You can search profiles by:
- Gender
- Age Range (Min/Max)
- City
- State
- Education
- Occupation

## Security Features

- Password hashing with bcrypt
- JWT token-based authentication
- Profile ownership verification
- Contact info privacy controls
- File upload validation

## Usage Guide

1. **Register/Login**: Create an account or login to add profiles
2. **Add Profile**: Click "Add Profile" to add a new unmarried person's profile
3. **Browse**: Use the search filters to find profiles
4. **View Details**: Click on any profile card to see full details
5. **Manage**: Edit or delete profiles you've added from the Dashboard

## Notes

- Profiles are only visible if marital status is "unmarried"
- Users can only edit/delete profiles they created
- Contact information is hidden by default (can be enabled per profile)
- Images are stored locally in the `uploads/` directory
- For production, consider using cloud storage (AWS S3, Cloudinary)



gotra 
birth place
birth time
sibling 
address 
