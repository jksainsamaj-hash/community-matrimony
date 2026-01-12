const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cloudinary = require('cloudinary').v2;
const Profile = require('../models/Profile');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Configure multer for memory storage (for Cloudinary upload)
const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Get all profiles with search/filter
router.get('/', async (req, res) => {
  try {
    const {
      name,
      gender,
      minAge,
      maxAge,
      city,
      state,
      birthPlace,
      gotra,
      education,
      occupation,
      page = 1,
      limit = 12
    } = req.query;

    // Build query
    const query = { maritalStatus: 'unmarried' };

    if (name) query.fullName = { $regex: name, $options: 'i' };
    if (gender) query.gender = gender;
    if (city) query.city = { $regex: city, $options: 'i' };
    if (state) query.state = { $regex: state, $options: 'i' };
    if (birthPlace) query.birthPlace = { $regex: birthPlace, $options: 'i' };
    if (gotra) query.gotra = { $regex: gotra, $options: 'i' };
    if (education) query.education = { $regex: education, $options: 'i' };
    if (occupation) query.occupation = { $regex: occupation, $options: 'i' };
    if (minAge || maxAge) {
      query.age = {};
      if (minAge) query.age.$gte = parseInt(minAge);
      if (maxAge) query.age.$lte = parseInt(maxAge);
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const profiles = await Profile.find(query)
      .select('-contactInfo') // Hide contact info in list view
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip)
      .populate('createdBy', 'name email');

    const total = await Profile.countDocuments(query);

    res.json({
      profiles,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit))
    });
  } catch (error) {
    console.error('Get profiles error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single profile
router.get('/:id', async (req, res) => {
  try {
    const profile = await Profile.findById(req.params.id)
      .populate('createdBy', 'name email');

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    // Hide contact info if user is not logged in or profile owner hasn't enabled visibility
    const profileData = profile.toObject();
    if (!req.headers.authorization) {
      // Not logged in - hide contact info
      delete profileData.contactInfo;
    } else {
      // Logged in - show contact info only if enabled
      if (!profileData.contactInfo.showPhone) {
        delete profileData.contactInfo.phone;
      }
      if (!profileData.contactInfo.showEmail) {
        delete profileData.contactInfo.email;
      }
    }

    res.json(profileData);
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Add profile (requires authentication)
router.post('/', authMiddleware, upload.array('photos', 5), async (req, res) => {
  try {
    const {
      fullName,
      gender,
      dob,
      birthPlace,
      birthTime,
      height,
      education,
      occupation,
      about,
      fatherName,
      motherName,
      gotra,
      siblings,
      city,
      state,
      address,
      phone,
      email,
      showPhone,
      showEmail
    } = req.body;

    // Validation
    if (!fullName || !gender || !dob || !fatherName || !motherName || !city || !state) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    // Handle uploaded photos - upload to Cloudinary
    let photos = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        try {
          const result = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
              { resource_type: 'image', folder: 'community-matrimony/profiles' },
              (error, result) => {
                if (error) reject(error);
                else resolve(result);
              }
            );
            stream.end(file.buffer);
          });
          photos.push(result.secure_url);
        } catch (uploadError) {
          console.error('Cloudinary upload error:', uploadError);
          return res.status(500).json({ message: 'Error uploading photos' });
        }
      }
    }

    // Calculate age
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    const profile = new Profile({
      createdBy: req.user._id,
      fullName,
      gender,
      dob: birthDate,
      birthPlace,
      birthTime,
      age,
      height,
      education,
      occupation,
      about,
      fatherName,
      motherName,
      gotra,
      siblings: siblings ? JSON.parse(siblings) : [],
      city,
      state,
      address,
      maritalStatus: 'unmarried',
      photos,
      contactInfo: {
        phone: phone || '',
        email: email || '',
        showPhone: showPhone === 'true' || showPhone === true,
        showEmail: showEmail === 'true' || showEmail === true
      }
    });

    await profile.save();
    await profile.populate('createdBy', 'name email');

    res.status(201).json({
      message: 'Profile created successfully',
      profile
    });
  } catch (error) {
    console.error('Create profile error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update profile (requires authentication + ownership)
router.put('/:id', authMiddleware, upload.array('photos', 5), async (req, res) => {
  try {
    const profile = await Profile.findById(req.params.id);

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    // Check ownership
    if (profile.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to edit this profile' });
    }

    const {
      fullName,
      gender,
      dob,
      birthPlace,
      birthTime,
      height,
      education,
      occupation,
      about,
      fatherName,
      motherName,
      gotra,
      siblings,
      city,
      state,
      address,
      phone,
      email,
      showPhone,
      showEmail
    } = req.body;

    // Update fields
    if (fullName) profile.fullName = fullName;
    if (gender) profile.gender = gender;
    if (dob) {
      profile.dob = new Date(dob);
      // Recalculate age
      const today = new Date();
      let age = today.getFullYear() - profile.dob.getFullYear();
      const monthDiff = today.getMonth() - profile.dob.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < profile.dob.getDate())) {
        age--;
      }
      profile.age = age;
    }
    if (birthPlace !== undefined) profile.birthPlace = birthPlace;
    if (birthTime !== undefined) profile.birthTime = birthTime;
    if (height !== undefined) profile.height = height;
    if (education !== undefined) profile.education = education;
    if (occupation !== undefined) profile.occupation = occupation;
    if (about !== undefined) profile.about = about;
    if (fatherName) profile.fatherName = fatherName;
    if (motherName) profile.motherName = motherName;
    if (gotra !== undefined) profile.gotra = gotra;
    if (siblings !== undefined) profile.siblings = siblings ? JSON.parse(siblings) : [];
    if (city) profile.city = city;
    if (state) profile.state = state;
    if (address !== undefined) profile.address = address;

    // Handle photos - upload to Cloudinary
    if (req.files && req.files.length > 0) {
      const newPhotos = [];
      for (const file of req.files) {
        try {
          const result = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
              { resource_type: 'image', folder: 'community-matrimony/profiles' },
              (error, result) => {
                if (error) reject(error);
                else resolve(result);
              }
            );
            stream.end(file.buffer);
          });
          newPhotos.push(result.secure_url);
        } catch (uploadError) {
          console.error('Cloudinary upload error:', uploadError);
          return res.status(500).json({ message: 'Error uploading photos' });
        }
      }
      profile.photos = [...profile.photos, ...newPhotos];
    }

    // Update contact info
    if (phone !== undefined) profile.contactInfo.phone = phone;
    if (email !== undefined) profile.contactInfo.email = email;
    if (showPhone !== undefined) profile.contactInfo.showPhone = showPhone === 'true' || showPhone === true;
    if (showEmail !== undefined) profile.contactInfo.showEmail = showEmail === 'true' || showEmail === true;

    await profile.save();
    await profile.populate('createdBy', 'name email');

    res.json({
      message: 'Profile updated successfully',
      profile
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete profile (requires authentication + ownership)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const profile = await Profile.findById(req.params.id);

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    // Check ownership or admin
    if (profile.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this profile' });
    }

    // Delete associated photos
    if (profile.photos && profile.photos.length > 0) {
      profile.photos.forEach(photoPath => {
        const fullPath = path.join(__dirname, '..', photoPath);
        if (fs.existsSync(fullPath)) {
          fs.unlinkSync(fullPath);
        }
      });
    }

    await profile.deleteOne();

    res.json({ message: 'Profile deleted successfully' });
  } catch (error) {
    console.error('Delete profile error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete photo from profile
router.delete('/:id/photos/:photoIndex', authMiddleware, async (req, res) => {
  try {
    const profile = await Profile.findById(req.params.id);

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    // Check ownership
    if (profile.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const photoIndex = parseInt(req.params.photoIndex);
    if (photoIndex < 0 || photoIndex >= profile.photos.length) {
      return res.status(400).json({ message: 'Invalid photo index' });
    }

    // Delete file
    const photoPath = path.join(__dirname, '..', profile.photos[photoIndex]);
    if (fs.existsSync(photoPath)) {
      fs.unlinkSync(photoPath);
    }

    // Remove from array
    profile.photos.splice(photoIndex, 1);
    await profile.save();

    res.json({ message: 'Photo deleted successfully', profile });
  } catch (error) {
    console.error('Delete photo error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

