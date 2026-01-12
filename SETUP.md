# Quick Setup Guide

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Create .env File

Create a `.env` file in the root directory with the following content:

```
MONGO_URI=mongodb://localhost:27017/community-matrimony
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
PORT=5000
```

**Important Notes:**
- For local MongoDB: Use `mongodb://localhost:27017/community-matrimony`
- For MongoDB Atlas: Use your connection string like `mongodb+srv://username:password@cluster.mongodb.net/community-matrimony`
- Change `JWT_SECRET` to a random secure string in production

## Step 3: Start MongoDB

### Local MongoDB:
```bash
# Windows
mongod

# Mac/Linux
sudo systemctl start mongod
```

### MongoDB Atlas:
- No need to start anything, just use your connection string in `.env`

## Step 4: Run the Application

```bash
# Development mode (auto-reload on changes)
npm run dev

# Production mode
npm start
```

## Step 5: Access the Application

Open your browser and navigate to:
```
http://localhost:5000
```

## First Steps

1. **Register** a new account
2. **Login** with your credentials
3. **Add a Profile** from the dashboard
4. **Browse Profiles** using search filters
5. **View Profile Details** by clicking on any profile card

## Troubleshooting

### MongoDB Connection Error
- Make sure MongoDB is running (if using local)
- Check your `.env` file has the correct `MONGO_URI`
- For MongoDB Atlas, ensure your IP is whitelisted

### Port Already in Use
- Change `PORT` in `.env` to a different port (e.g., 5001)
- Or stop the process using port 5000

### Image Upload Not Working
- Ensure the `uploads/` directory exists
- Check file permissions
- Verify file size is under 5MB

## Need Help?

Check the main `README.md` for detailed documentation.

