import { Link, useNavigate } from 'react-router-dom';
import { Home, ArrowBack, SearchOff } from '@mui/icons-material';
import MainLayout from '../layout/Layout';

const PageNotFound = () => {
  const navigate = useNavigate();

  return (
    <MainLayout>
      <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 px-4">
        <div className="max-w-2xl w-full">
          {/* Main Content */}
          <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* Header Section with Gradient */}
            <div className="bg-gradient-to-r from-blue-900 to-blue-800 text-white px-8 py-12 text-center">
              <div className="flex justify-center mb-6">
                <div className="bg-white/10 backdrop-blur-sm rounded-full p-6 inline-block">
                  <SearchOff className="w-20 h-20 text-white" />
                </div>
              </div>
              <h1 className="text-7xl font-bold mb-2">404</h1>
              <p className="text-xl font-medium text-blue-100">Page Not Found</p>
            </div>

            {/* Body Section */}
            <div className="px-8 py-10 text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Oops! We couldn't find that page</h2>
              <p className="text-gray-600 mb-8 leading-relaxed">The page you're looking for doesn't exist or has been moved. Don't worry, you can navigate back to safety using the buttons below.</p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <button onClick={() => navigate('/')} className="flex items-center space-x-2 px-6 py-3 border-2 border-blue-900 text-blue-900 rounded-lg hover:bg-blue-50 transition-all font-semibold shadow-md hover:shadow-lg transform hover:-translate-y-0.5 w-full sm:w-auto">
                  <ArrowBack className="w-5 h-5" />
                  <span>Go Back</span>
                </button>
                <Link to="/" className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-900 to-blue-800 text-white rounded-lg hover:from-blue-800 hover:to-blue-700 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 w-full sm:w-auto justify-center">
                  <Home className="w-5 h-5" />
                  <span>Back to Home</span>
                </Link>
              </div>
            </div>
          </div>
          {/* Additional Help Text */}
          <div className="text-center mt-6">
            <p className="text-gray-500 text-sm">If you believe this is an error, please contact your system administrator.</p>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default PageNotFound;
