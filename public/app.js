// API Base URL
const API_BASE = '/api';

// State
let currentUser = null;
let currentPage = 'profiles';
let currentPageNum = 1;
let editingProfileId = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    showPage('profiles');
    loadProfiles();
});

// Check authentication status
async function checkAuth() {
    const token = localStorage.getItem('token');
    if (token) {
        try {
            const response = await fetch(`${API_BASE}/auth/me`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (response.ok) {
                const data = await response.json();
                currentUser = data.user;
                updateNav();
            } else {
                localStorage.removeItem('token');
            }
        } catch (error) {
            console.error('Auth check error:', error);
            localStorage.removeItem('token');
        }
    } else {
        updateNav();
    }
}

// Update navigation based on auth status
function updateNav() {
    const authLinks = document.getElementById('authLinks');
    const userLinks = document.getElementById('userLinks');
    
    if (currentUser) {
        authLinks.style.display = 'none';
        userLinks.style.display = 'flex';
    } else {
        authLinks.style.display = 'flex';
        userLinks.style.display = 'none';
    }
}

// Page navigation
function showPage(pageName) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
        page.style.display = 'none';
    });
    
    currentPage = pageName;
    
    // Show selected page
    const pageElement = document.getElementById(`${pageName}-page`);
    if (pageElement) {
        pageElement.style.display = 'block';
    }
    
    // Load page-specific data
    if (pageName === 'profiles') {
        loadProfiles();
    } else if (pageName === 'dashboard') {
        loadDashboard();
    } else if (pageName === 'add-profile') {
        if (!currentUser) {
            alert('Please login to add profiles');
            showPage('login');
            return;
        }
        document.getElementById('addProfileForm').reset();
    }
}

// Authentication
async function handleRegister(e) {
    e.preventDefault();
    
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const phone = document.getElementById('registerPhone').value;
    const password = document.getElementById('registerPassword').value;
    
    try {
        const response = await fetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, email, phone, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            updateNav();
            alert('Registration successful!');
            showPage('dashboard');
        } else {
            alert(data.message || 'Registration failed');
        }
    } catch (error) {
        console.error('Register error:', error);
        alert('An error occurred. Please try again.');
    }
}

async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            updateNav();
            alert('Login successful!');
            showPage('dashboard');
        } else {
            alert(data.message || 'Login failed');
        }
    } catch (error) {
        console.error('Login error:', error);
        alert('An error occurred. Please try again.');
    }
}

function logout() {
    localStorage.removeItem('token');
    currentUser = null;
    updateNav();
    showPage('profiles');
    alert('Logged out successfully');
}

// Profile Management
async function loadProfiles(page = 1) {
    currentPageNum = page;
    const loading = document.getElementById('loading');
    const profilesList = document.getElementById('profilesList');
    const noResults = document.getElementById('noResults');
    
    loading.style.display = 'block';
    profilesList.innerHTML = '';
    noResults.style.display = 'none';
    
    // Get filter values
    const name = document.getElementById('filterName')?.value || '';
    const gender = document.getElementById('filterGender')?.value || '';
    const minAge = document.getElementById('filterMinAge')?.value || '';
    const maxAge = document.getElementById('filterMaxAge')?.value || '';
    const education = document.getElementById('filterEducation')?.value || '';
    const occupation = document.getElementById('filterOccupation')?.value || '';
    
    // Build query string
    const params = new URLSearchParams({
        page: page.toString(),
        limit: '12'
    });
    
    if (name) params.append('name', name);
    if (gender) params.append('gender', gender);
    if (minAge) params.append('minAge', minAge);
    if (maxAge) params.append('maxAge', maxAge);
    if (education) params.append('education', education);
    if (occupation) params.append('occupation', occupation);
    
    try {
        const response = await fetch(`${API_BASE}/profiles?${params}`);
        const data = await response.json();
        
        loading.style.display = 'none';
        
        if (data.profiles && data.profiles.length > 0) {
            displayProfiles(data.profiles);
            displayPagination(data.page, data.pages);
        } else {
            noResults.style.display = 'block';
        }
    } catch (error) {
        console.error('Load profiles error:', error);
        loading.style.display = 'none';
        alert('Failed to load profiles');
    }
}

function displayProfiles(profiles) {
    const profilesList = document.getElementById('profilesList');
    profilesList.innerHTML = '';
    
    profiles.forEach(profile => {
        const card = document.createElement('div');
        card.className = 'profile-card';
        card.onclick = () => viewProfile(profile._id);
        
        const photo = profile.photos && profile.photos.length > 0 
            ? `<img src="${profile.photos[0]}" alt="${profile.fullName}" class="profile-card-image">`
            : `<div class="profile-card-image" style="display: flex; align-items: center; justify-content: center; color: var(--text-light);">No Photo</div>`;
        
        card.innerHTML = `
            ${photo}
            <div class="profile-card-body">
                <div class="profile-card-name">${profile.fullName}</div>
                <div class="profile-card-info">Age: ${profile.age} years</div>
                <div class="profile-card-info">${profile.city}, ${profile.state}</div>
                ${profile.education ? `<div class="profile-card-info">${profile.education}</div>` : ''}
                ${profile.occupation ? `<div class="profile-card-info">${profile.occupation}</div>` : ''}
            </div>
        `;
        
        profilesList.appendChild(card);
    });
}

function displayPagination(currentPage, totalPages) {
    const pagination = document.getElementById('pagination');
    pagination.innerHTML = '';
    
    if (totalPages <= 1) return;
    
    // Previous button
    const prevBtn = document.createElement('button');
    prevBtn.textContent = '← Previous';
    prevBtn.disabled = currentPage === 1;
    prevBtn.onclick = () => loadProfiles(currentPage - 1);
    pagination.appendChild(prevBtn);
    
    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            const pageBtn = document.createElement('button');
            pageBtn.textContent = i;
            pageBtn.className = i === currentPage ? 'active' : '';
            pageBtn.onclick = () => loadProfiles(i);
            pagination.appendChild(pageBtn);
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            const ellipsis = document.createElement('span');
            ellipsis.textContent = '...';
            ellipsis.style.padding = '0.5rem';
            pagination.appendChild(ellipsis);
        }
    }
    
    // Next button
    const nextBtn = document.createElement('button');
    nextBtn.textContent = 'Next →';
    nextBtn.disabled = currentPage === totalPages;
    nextBtn.onclick = () => loadProfiles(currentPage + 1);
    pagination.appendChild(nextBtn);
}

function searchProfiles() {
    loadProfiles(1);
}

function clearFilters() {
    document.getElementById('filterName').value = '';
    document.getElementById('filterGender').value = '';
    document.getElementById('filterMinAge').value = '';
    document.getElementById('filterMaxAge').value = '';
    document.getElementById('filterEducation').value = '';
    document.getElementById('filterOccupation').value = '';
    loadProfiles(1);
}

async function viewProfile(profileId) {
    try {
        const token = localStorage.getItem('token');
        const headers = {
            'Content-Type': 'application/json'
        };
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        
        const response = await fetch(`${API_BASE}/profiles/${profileId}`, {
            headers
        });
        
        const profile = await response.json();
        
        if (response.ok) {
            displayProfileDetail(profile);
            showPage('profile-detail');
        } else {
            alert('Failed to load profile');
        }
    } catch (error) {
        console.error('View profile error:', error);
        alert('An error occurred');
    }
}

function displayProfileDetail(profile) {
    const profileDetail = document.getElementById('profileDetail');
    
    const mainPhoto = profile.photos && profile.photos.length > 0 ? profile.photos[0] : '';
    const photosHTML = profile.photos && profile.photos.length > 0
        ? profile.photos.map((photo, index) => `
            <img src="${photo}" alt="Photo ${index + 1}" 
                 class="profile-detail-thumbnail ${index === 0 ? 'active' : ''}"
                 onclick="changeMainPhoto('${photo}', this)">
        `).join('')
        : '<div style="text-align: center; color: var(--text-light);">No photos available</div>';
    
    const contactInfo = profile.contactInfo || {};
    const contactHTML = (contactInfo.phone || contactInfo.email) 
        ? `
            <div class="profile-detail-section">
                <h3>Contact Information</h3>
                ${contactInfo.phone ? `<div class="profile-detail-row">
                    <div class="profile-detail-label">Phone</div>
                    <div class="profile-detail-value">${contactInfo.phone}</div>
                </div>` : ''}
                ${contactInfo.email ? `<div class="profile-detail-row">
                    <div class="profile-detail-label">Email</div>
                    <div class="profile-detail-value">${contactInfo.email}</div>
                </div>` : ''}
            </div>
        `
        : '';
    
    profileDetail.innerHTML = `
        <div class="profile-detail-header">
            <div class="profile-detail-photos">
                <img src="${mainPhoto || '/placeholder.jpg'}" alt="${profile.fullName}" 
                     class="profile-detail-main-photo" id="mainPhoto">
                <div class="profile-detail-thumbnails">
                    ${photosHTML}
                </div>
            </div>
            <div class="profile-detail-info">
                <h1>${profile.fullName}</h1>
                <div class="profile-detail-section">
                    <h3>Personal Details</h3>
                    <div class="profile-detail-row">
                        <div class="profile-detail-label">Age</div>
                        <div class="profile-detail-value">${profile.age} years</div>
                    </div>
                    <div class="profile-detail-row">
                        <div class="profile-detail-label">Gender</div>
                        <div class="profile-detail-value">${profile.gender.charAt(0).toUpperCase() + profile.gender.slice(1)}</div>
                    </div>
                    ${profile.birthPlace ? `<div class="profile-detail-row">
                        <div class="profile-detail-label">Birth Place</div>
                        <div class="profile-detail-value">${profile.birthPlace}</div>
                    </div>` : ''}
                    ${profile.birthTime ? `<div class="profile-detail-row">
                        <div class="profile-detail-label">Birth Time</div>
                        <div class="profile-detail-value">${profile.birthTime}</div>
                    </div>` : ''}
                    ${profile.height ? `<div class="profile-detail-row">
                        <div class="profile-detail-label">Height</div>
                        <div class="profile-detail-value">${profile.height}</div>
                    </div>` : ''}
                    ${profile.education ? `<div class="profile-detail-row">
                        <div class="profile-detail-label">Education</div>
                        <div class="profile-detail-value">${profile.education}</div>
                    </div>` : ''}
                    ${profile.occupation ? `<div class="profile-detail-row">
                        <div class="profile-detail-label">Occupation</div>
                        <div class="profile-detail-value">${profile.occupation}</div>
                    </div>` : ''}
                    ${profile.about ? `<div class="profile-detail-row">
                        <div class="profile-detail-label">About</div>
                        <div class="profile-detail-value">${profile.about}</div>
                    </div>` : ''}
                </div>
                <div class="profile-detail-section">
                    <h3>Family Details</h3>
                    <div class="profile-detail-row">
                        <div class="profile-detail-label">Father Name</div>
                        <div class="profile-detail-value">${profile.fatherName}</div>
                    </div>
                    <div class="profile-detail-row">
                        <div class="profile-detail-label">Mother Name</div>
                        <div class="profile-detail-value">${profile.motherName}</div>
                    </div>
                    ${profile.gotra ? `<div class="profile-detail-row">
                        <div class="profile-detail-label">Gotra</div>
                        <div class="profile-detail-value">${profile.gotra}</div>
                    </div>` : ''}
                    ${profile.siblings && profile.siblings.length > 0 ? `<div class="profile-detail-row">
                        <div class="profile-detail-label">Siblings</div>
                        <div class="profile-detail-value">
                            ${profile.siblings.map(sibling => `${sibling.name} (${sibling.relation}${sibling.age ? `, ${sibling.age} years` : ''})`).join(', ')}
                        </div>
                    </div>` : ''}
                </div>
                <div class="profile-detail-section">
                    <h3>Location</h3>
                    <div class="profile-detail-row">
                        <div class="profile-detail-label">City</div>
                        <div class="profile-detail-value">${profile.city}</div>
                    </div>
                    <div class="profile-detail-row">
                        <div class="profile-detail-label">State</div>
                        <div class="profile-detail-value">${profile.state}</div>
                    </div>
                    ${profile.address ? `<div class="profile-detail-row">
                        <div class="profile-detail-label">Address</div>
                        <div class="profile-detail-value">${profile.address}</div>
                    </div>` : ''}
                </div>
                ${contactHTML}
                ${currentUser && profile.createdBy && profile.createdBy._id === currentUser.id 
                    ? `<div class="profile-card-actions" style="margin-top: 2rem;">
                        <button class="btn btn-primary" onclick="editProfile('${profile._id}')">Edit Profile</button>
                        <button class="btn btn-danger" onclick="deleteProfile('${profile._id}')">Delete Profile</button>
                    </div>`
                    : ''}
            </div>
        </div>
    `;
}

function changeMainPhoto(photoUrl, thumbnail) {
    document.getElementById('mainPhoto').src = photoUrl;
    document.querySelectorAll('.profile-detail-thumbnail').forEach(thumb => {
        thumb.classList.remove('active');
    });
    thumbnail.classList.add('active');
}

// Add Profile
async function handleAddProfile(e) {
    e.preventDefault();
    
    if (!currentUser) {
        alert('Please login to add profiles');
        showPage('login');
        return;
    }
    
    const formData = new FormData();
    formData.append('fullName', document.getElementById('profileFullName').value);
    formData.append('gender', document.getElementById('profileGender').value);
    formData.append('dob', document.getElementById('profileDob').value);
    formData.append('birthPlace', document.getElementById('profileBirthPlace').value);
    formData.append('birthTime', document.getElementById('profileBirthTime').value);
    formData.append('height', document.getElementById('profileHeight').value);
    formData.append('education', document.getElementById('profileEducation').value);
    formData.append('occupation', document.getElementById('profileOccupation').value);
    formData.append('about', document.getElementById('profileAbout').value);
    formData.append('fatherName', document.getElementById('profileFatherName').value);
    formData.append('motherName', document.getElementById('profileMotherName').value);
    formData.append('gotra', document.getElementById('profileGotra').value);
    
    // Collect siblings
    const siblingEntries = document.querySelectorAll('#siblingsContainer .sibling-entry');
    const siblings = [];
    siblingEntries.forEach(entry => {
        const name = entry.querySelector('.siblingName').value;
        const relation = entry.querySelector('.siblingRelation').value;
        const age = entry.querySelector('.siblingAge').value;
        if (name && relation) {
            siblings.push({ name, relation, age: age ? parseInt(age) : null });
        }
    });
    formData.append('siblings', JSON.stringify(siblings));
    
    formData.append('city', document.getElementById('profileCity').value);
    formData.append('state', document.getElementById('profileState').value);
    formData.append('address', document.getElementById('profileAddress').value);
    formData.append('phone', document.getElementById('profilePhone').value);
    formData.append('email', document.getElementById('profileEmail').value);
    formData.append('showPhone', document.getElementById('profileShowPhone').checked);
    formData.append('showEmail', document.getElementById('profileShowEmail').checked);
    
    const photos = document.getElementById('profilePhotos').files;
    for (let i = 0; i < photos.length; i++) {
        formData.append('photos', photos[i]);
    }
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/profiles`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('Profile added successfully!');
            document.getElementById('addProfileForm').reset();
            showPage('dashboard');
            loadDashboard();
        } else {
            alert(data.message || 'Failed to add profile');
        }
    } catch (error) {
        console.error('Add profile error:', error);
        alert('An error occurred. Please try again.');
    }
}

// Dashboard
async function loadDashboard() {
    if (!currentUser) {
        showPage('login');
        return;
    }
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/profiles`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Filter profiles created by current user
            const myProfiles = data.profiles.filter(p => 
                p.createdBy && p.createdBy._id === currentUser.id
            );
            
            document.getElementById('myProfilesCount').textContent = myProfiles.length;
            displayMyProfiles(myProfiles);
        }
    } catch (error) {
        console.error('Load dashboard error:', error);
    }
}

function displayMyProfiles(profiles) {
    const myProfilesList = document.getElementById('myProfilesList');
    myProfilesList.innerHTML = '';
    
    if (profiles.length === 0) {
        myProfilesList.innerHTML = '<p style="text-align: center; color: var(--text-light);">No profiles added yet. <a href="#" onclick="showPage(\'add-profile\')">Add your first profile</a></p>';
        return;
    }
    
    profiles.forEach(profile => {
        const card = document.createElement('div');
        card.className = 'profile-card';
        
        const photo = profile.photos && profile.photos.length > 0 
            ? `<img src="${profile.photos[0]}" alt="${profile.fullName}" class="profile-card-image">`
            : `<div class="profile-card-image" style="display: flex; align-items: center; justify-content: center; color: var(--text-light);">No Photo</div>`;
        
        card.innerHTML = `
            ${photo}
            <div class="profile-card-body">
                <div class="profile-card-name">${profile.fullName}</div>
                <div class="profile-card-info">Age: ${profile.age} years</div>
                <div class="profile-card-info">${profile.city}, ${profile.state}</div>
                <div class="profile-card-actions">
                    <button class="btn btn-primary" onclick="editProfile('${profile._id}')">Edit</button>
                    <button class="btn btn-danger" onclick="deleteProfile('${profile._id}')">Delete</button>
                </div>
            </div>
        `;
        
        myProfilesList.appendChild(card);
    });
}

// Edit Profile
async function editProfile(profileId) {
    editingProfileId = profileId;
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/profiles/${profileId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const profile = await response.json();
        
        if (response.ok) {
            // Populate form
            document.getElementById('editProfileId').value = profile._id;
            document.getElementById('editFullName').value = profile.fullName;
            document.getElementById('editGender').value = profile.gender;
            document.getElementById('editDob').value = new Date(profile.dob).toISOString().split('T')[0];
            document.getElementById('editBirthPlace').value = profile.birthPlace || '';
            document.getElementById('editBirthTime').value = profile.birthTime || '';
            document.getElementById('editHeight').value = profile.height || '';
            document.getElementById('editEducation').value = profile.education || '';
            document.getElementById('editOccupation').value = profile.occupation || '';
            document.getElementById('editAbout').value = profile.about || '';
            document.getElementById('editFatherName').value = profile.fatherName;
            document.getElementById('editMotherName').value = profile.motherName;
            document.getElementById('editGotra').value = profile.gotra || '';
            
            // Populate siblings
            populateEditSiblings(profile.siblings || []);
            
            document.getElementById('editCity').value = profile.city;
            document.getElementById('editState').value = profile.state;
            document.getElementById('editAddress').value = profile.address || '';
            document.getElementById('editPhone').value = profile.contactInfo?.phone || '';
            document.getElementById('editEmail').value = profile.contactInfo?.email || '';
            document.getElementById('editShowPhone').checked = profile.contactInfo?.showPhone || false;
            document.getElementById('editShowEmail').checked = profile.contactInfo?.showEmail || false;
            
            // Display current photos
            displayCurrentPhotos(profile.photos || []);
            
            showPage('edit-profile');
        } else {
            alert('Failed to load profile');
        }
    } catch (error) {
        console.error('Edit profile error:', error);
        alert('An error occurred');
    }
}

function displayCurrentPhotos(photos) {
    const currentPhotos = document.getElementById('currentPhotos');
    currentPhotos.innerHTML = '';
    
    if (photos.length === 0) {
        currentPhotos.innerHTML = '<p style="color: var(--text-light);">No photos</p>';
        return;
    }
    
    photos.forEach((photo, index) => {
        const photoItem = document.createElement('div');
        photoItem.className = 'photo-preview-item';
        photoItem.innerHTML = `
            <img src="${photo}" alt="Photo ${index + 1}">
            <button class="delete-photo" onclick="deletePhotoFromProfile(${index})">×</button>
        `;
        currentPhotos.appendChild(photoItem);
    });
}

async function deletePhotoFromProfile(photoIndex) {
    if (!confirm('Are you sure you want to delete this photo?')) return;
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/profiles/${editingProfileId}/photos/${photoIndex}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            // Reload profile to refresh photos
            editProfile(editingProfileId);
        } else {
            alert('Failed to delete photo');
        }
    } catch (error) {
        console.error('Delete photo error:', error);
        alert('An error occurred');
    }
}

async function handleEditProfile(e) {
    e.preventDefault();
    
    const formData = new FormData();
    formData.append('fullName', document.getElementById('editFullName').value);
    formData.append('gender', document.getElementById('editGender').value);
    formData.append('dob', document.getElementById('editDob').value);
    formData.append('birthPlace', document.getElementById('editBirthPlace').value);
    formData.append('birthTime', document.getElementById('editBirthTime').value);
    formData.append('height', document.getElementById('editHeight').value);
    formData.append('education', document.getElementById('editEducation').value);
    formData.append('occupation', document.getElementById('editOccupation').value);
    formData.append('about', document.getElementById('editAbout').value);
    formData.append('fatherName', document.getElementById('editFatherName').value);
    formData.append('motherName', document.getElementById('editMotherName').value);
    formData.append('gotra', document.getElementById('editGotra').value);
    
    // Collect siblings
    const siblingEntries = document.querySelectorAll('#editSiblingsContainer .sibling-entry');
    const siblings = [];
    siblingEntries.forEach(entry => {
        const name = entry.querySelector('.siblingName').value;
        const relation = entry.querySelector('.siblingRelation').value;
        const age = entry.querySelector('.siblingAge').value;
        if (name && relation) {
            siblings.push({ name, relation, age: age ? parseInt(age) : null });
        }
    });
    formData.append('siblings', JSON.stringify(siblings));
    
    formData.append('city', document.getElementById('editCity').value);
    formData.append('state', document.getElementById('editState').value);
    formData.append('address', document.getElementById('editAddress').value);
    formData.append('phone', document.getElementById('editPhone').value);
    formData.append('email', document.getElementById('editEmail').value);
    formData.append('showPhone', document.getElementById('editShowPhone').checked);
    formData.append('showEmail', document.getElementById('editShowEmail').checked);
    
    const photos = document.getElementById('editPhotos').files;
    for (let i = 0; i < photos.length; i++) {
        formData.append('photos', photos[i]);
    }
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/profiles/${editingProfileId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('Profile updated successfully!');
            showPage('dashboard');
            loadDashboard();
        } else {
            alert(data.message || 'Failed to update profile');
        }
    } catch (error) {
        console.error('Update profile error:', error);
        alert('An error occurred. Please try again.');
    }
}

// Delete Profile
async function deleteProfile(profileId) {
    if (!confirm('Are you sure you want to delete this profile? This action cannot be undone.')) {
        return;
    }
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/profiles/${profileId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('Profile deleted successfully!');
            if (currentPage === 'profile-detail') {
                showPage('profiles');
            } else {
                loadDashboard();
            }
        } else {
            alert(data.message || 'Failed to delete profile');
        }
    } catch (error) {
        console.error('Delete profile error:', error);
        alert('An error occurred. Please try again.');
    }
}

// Sibling Management Functions
function addSibling(containerId) {
    const container = document.getElementById(containerId);
    const siblingEntry = document.createElement('div');
    siblingEntry.className = 'sibling-entry';
    siblingEntry.innerHTML = `
        <div class="form-row">
            <div class="form-group">
                <input type="text" class="siblingName" placeholder="Sibling Name">
            </div>
            <div class="form-group">
                <select class="siblingRelation">
                    <option value="">Relation</option>
                    <option value="brother">Brother</option>
                    <option value="sister">Sister</option>
                </select>
            </div>
            <div class="form-group">
                <input type="number" class="siblingAge" placeholder="Age">
            </div>
            <div class="form-group">
                <button type="button" class="btn btn-small btn-danger removeSibling">Remove</button>
            </div>
        </div>
    `;
    container.appendChild(siblingEntry);
    
    // Add event listener to remove button
    siblingEntry.querySelector('.removeSibling').addEventListener('click', function() {
        container.removeChild(siblingEntry);
    });
}

function populateEditSiblings(siblings) {
    const container = document.getElementById('editSiblingsContainer');
    container.innerHTML = '';
    
    siblings.forEach(sibling => {
        const siblingEntry = document.createElement('div');
        siblingEntry.className = 'sibling-entry';
        siblingEntry.innerHTML = `
            <div class="form-row">
                <div class="form-group">
                    <input type="text" class="siblingName" placeholder="Sibling Name" value="${sibling.name || ''}">
                </div>
                <div class="form-group">
                    <select class="siblingRelation">
                        <option value="">Relation</option>
                        <option value="brother" ${sibling.relation === 'brother' ? 'selected' : ''}>Brother</option>
                        <option value="sister" ${sibling.relation === 'sister' ? 'selected' : ''}>Sister</option>
                    </select>
                </div>
                <div class="form-group">
                    <input type="number" class="siblingAge" placeholder="Age" value="${sibling.age || ''}">
                </div>
                <div class="form-group">
                    <button type="button" class="btn btn-small btn-danger removeSibling">Remove</button>
                </div>
            </div>
        `;
        container.appendChild(siblingEntry);
        
        // Add event listener to remove button
        siblingEntry.querySelector('.removeSibling').addEventListener('click', function() {
            container.removeChild(siblingEntry);
        });
    });
}

// Initialize sibling functionality when page loads
document.addEventListener('DOMContentLoaded', () => {
    // Add event listeners for add sibling buttons
    document.getElementById('addSiblingBtn')?.addEventListener('click', () => addSibling('siblingsContainer'));
    document.getElementById('editAddSiblingBtn')?.addEventListener('click', () => addSibling('editSiblingsContainer'));
});

