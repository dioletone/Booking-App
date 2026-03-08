# Booking-App

A full-stack hotel booking application built with React, featuring user authentication, hotel search and booking, admin dashboard, and theme customization.

## 🚀 Features

### User Features
- 🔐 **User Authentication**: Login, registration, password recovery, and email verification
- 🔍 **Hotel Search**: Search hotels by city, dates, and guest options
- 📅 **Room Booking**: View hotel details, select rooms, and make bookings
- 👤 **User Profile**: Manage profile information and view booking history
- 🎨 **Theme Customization**: Customize app theme and colors
- ⭐ **Reviews & Ratings**: View and leave comments on hotels
- 📱 **Responsive Design**: Works seamlessly on desktop and mobile devices

### Admin Features
- 📊 **Admin Dashboard**: Comprehensive overview with statistics and charts
- 👥 **User Management**: View, edit, and manage user accounts
- 🏨 **Hotel Management**: Full CRUD operations for hotels
- 🛏️ **Room Management**: Manage rooms for each hotel
- 📋 **Booking Management**: View and manage all bookings
- 📈 **Analytics**: Visual data representation with charts

## 🛠️ Technology Stack

### Frontend
- **React** - UI library
- **React Router** - Client-side routing
- **Axios** - HTTP client for API requests
- **Material-UI (MUI)** - UI component library for admin panel
- **React Context API** - State management
- **Unsplash API** - City images

### Backend
- **Node.js/Express** - Backend API (running on `localhost:8800`)
- **MongoDB** - Database (assumed based on API structure)

## 📁 Project Structure

```
Booking-App/
├── admin/                    # Admin panel components
│   ├── AdminPage.jsx         # Main admin page
│   ├── AdminRoomPage.jsx     # Room management page
│   ├── components/            # Admin components
│   │   ├── Chart/           # Chart components
│   │   ├── DashBoard/        # Dashboard components
│   │   ├── RoomCard/         # Room card components
│   │   ├── SideBar/          # Admin sidebar
│   │   ├── Table/            # Data tables (Users, Hotels, Bookings, Rooms)
│   │   └── UserCard/         # User card components
│   └── styles/               # Admin-specific styles
├── context/                  # React Context providers
│   ├── AuthProvider.jsx      # Authentication context
│   ├── BookingContext.jsx    # Booking state management
│   ├── SearchContext.jsx     # Search state management
│   ├── ThemeContext.jsx      # Theme customization
│   ├── OptionsContext.jsx    # Filter/sort options
│   ├── ProtectedRoute.jsx    # Route protection for authenticated users
│   └── AdminRoute.jsx        # Route protection for admin users
├── hooks/                    # Custom React hooks
│   ├── useFetch.jsx          # Data fetching hook
│   └── useCityImages.jsx     # City image fetching hook
├── pages/                    # Page components
│   ├── HomePage.jsx          # Landing page
│   ├── LoginPage.jsx         # Login page
│   ├── RegisterPage.jsx      # Registration page
│   ├── ForgotPage.jsx        # Password recovery
│   ├── ActivePage.jsx        # Email verification
│   ├── CityPage.jsx          # Hotel listings by city
│   ├── BookingPage.jsx       # Hotel details and booking
│   ├── ProfilePage.jsx        # User profile
│   └── ProfileBookingsPage.jsx # Booking history
├── src/                      # Source files
│   ├── App.jsx               # Main app component with routing
│   └── index.js              # Entry point
├── styles/                   # Global styles
└── README.md                 # This file
```

## 🚦 Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Backend API server running on `http://localhost:8800`

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Booking-App
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Configure environment variables**
   
   Create a `.env` file in the root directory (if needed):
   ```env
   REACT_APP_API_URL=http://localhost:8800
   REACT_APP_UNSPLASH_API_KEY=your_unsplash_api_key
   ```

4. **Start the development server**
   ```bash
   npm start
   # or
   yarn start
   ```

5. **Open your browser**
   
   Navigate to `http://localhost:3000` (or the port shown in your terminal)

## 🔧 Configuration

### API Configuration

The app is configured to connect to a backend API at `http://localhost:8800`. Make sure your backend server is running before starting the frontend.

### Unsplash API Key

The app uses Unsplash API for city images. Update the API key in `hooks/useCityImages.jsx`:

```javascript
const API_KEY = 'your_unsplash_api_key';
```

## 📍 Routes

### Public Routes
- `/` - Home page
- `/login` - Login page
- `/register` - Registration page
- `/forgot-password` - Password recovery
- `/activate/:token` - Email verification

### Protected Routes (Requires Authentication)
- `/profile` - User profile page
- `/profile/bookings` - User booking history
- `/city/:cityName/dates/:dates/options/:options` - Hotel search results
- `/hotel/:hotelID` - Hotel details and booking page

### Admin Routes (Requires Admin Privileges)
- `/admin` - Admin dashboard
- `/admin/hotel-rooms/:hotelId` - Room management for specific hotel

## 🔌 API Endpoints

The application communicates with the following backend endpoints:

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/check` - Check authentication status
- `GET /api/auth/activate/:token` - Activate user account

### Users
- `GET /api/users/:id` - Get user details
- `PUT /api/users/:id` - Update user information

### Hotels
- `GET /api/hotels` - Get all hotels
- `GET /api/hotels/:id` - Get hotel by ID
- `POST /api/hotels` - Create new hotel (Admin)
- `PUT /api/hotels/:id` - Update hotel (Admin)
- `DELETE /api/hotels/:id` - Delete hotel (Admin)

### Rooms
- `GET /api/rooms/:city/:startDate/:endDate/:adult/:children/:room` - Get available rooms

### Bookings
- `GET /api/bookings/user/:userId` - Get user bookings
- `POST /api/bookings` - Create new booking
- `GET /api/bookings` - Get all bookings (Admin)

## 🎨 Features in Detail

### Search Functionality
- Search hotels by city
- Filter by check-in/check-out dates
- Filter by number of adults, children, and rooms
- Sort and filter options (type, facilities, ratings)
- Search state persistence in localStorage

### Booking Process
1. Search for hotels
2. View hotel details with photos and amenities
3. Select available rooms
4. Complete booking (requires authentication)
5. View booking in profile

### Theme Customization
- Multiple theme options
- Custom color picker
- Theme persistence in localStorage
- CSS variable-based theming

### Admin Dashboard
- User management with CRUD operations
- Hotel management with full editing capabilities
- Room management per hotel
- Booking overview and management
- Statistics and charts
- Data tables with Material-UI

## 🔐 Authentication Flow

1. **Registration**: User registers → Email verification sent
2. **Activation**: User clicks activation link → Account activated
3. **Login**: User logs in → Session created → Redirect based on role
4. **Protected Routes**: Check authentication → Redirect to login if not authenticated
5. **Admin Routes**: Check admin privileges → Logout if not admin

## 📦 State Management

The application uses React Context API for state management:

- **AuthProvider**: Manages user authentication state
- **SearchContext**: Handles search parameters and results
- **BookingContext**: Manages user bookings
- **ThemeContext**: Controls theme and color settings
- **OptionsContext**: Manages sort and filter options

## 🎯 Custom Hooks

### useFetch
A reusable hook for data fetching with loading and error states:
```javascript
const { data, loading, error, reFetch } = useFetch(url);
```

### useCityImages
Fetches and caches city images from Unsplash API:
```javascript
const imageUrls = useCityImages(cities, 'regular');
```

## 🐛 Troubleshooting

### Common Issues

1. **API Connection Errors**
   - Ensure backend server is running on `http://localhost:8800`
   - Check CORS configuration on backend
   - Verify API endpoints are correct

2. **Authentication Issues**
   - Clear browser cookies and localStorage
   - Check backend session configuration
   - Verify `withCredentials: true` in axios requests

3. **Missing Components**
   - Some components referenced in pages may need to be created
   - Check import paths in page files

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License.

## 👨‍💻 Author

HaPhan

## 🙏 Acknowledgments

- Material-UI for admin components
- Unsplash for city images
- React Router for routing solution

---

**Note**: This application requires a backend API server to function properly. Make sure your backend is configured and running before starting the frontend application.
