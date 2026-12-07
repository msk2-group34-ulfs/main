import { useEffect, useState } from 'react';
import { Search, Package, MapPin, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api, { fileUrl } from '../../services/api';
import { CATEGORY_LABELS, formatDate } from '../../constants';
import heroImage from '../../assets/images/ousl-building.jpg';

const Home = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [recentItems, setRecentItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api
      .get('/found-items/recent', { params: { limit: 8 } })
      .then((res) => {
        if (active) setRecentItems(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setRecentItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div
        className="relative bg-cover bg-center h-[520px] flex items-center justify-center"
        style={{
          backgroundImage: `url(${heroImage})`,
          backgroundBlendMode: 'overlay',
          backgroundColor: 'rgba(15, 23, 42, 0.55)',
        }}
      >
        <div className="text-center text-white z-10 px-4 max-w-3xl">
          <h1 className="text-4xl sm:text-5xl font-bold mb-4">Welcome to OUSL Lost &amp; Found</h1>
          <p className="text-base sm:text-lg mb-8 text-gray-100">
            Your trusted platform for reuniting lost items with their owners within the Open University of Sri Lanka community.
          </p>

          <form onSubmit={handleSearch} className="max-w-xl mx-auto">
            <div className="relative">
              <input
                type="text"
                placeholder="Search found items (e.g., laptop, umbrella, wallet...)"
                className="w-full px-4 py-3.5 pr-14 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-lg"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button
                type="submit"
                className="absolute right-2 top-1.5 bg-secondary text-white p-2.5 rounded-lg hover:bg-blue-700 transition"
                aria-label="Search"
              >
                <Search className="w-5 h-5" />
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Recently Found Items */}
      <div className="container mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Recently Found Items</h2>
          <button
            onClick={() => navigate('/search')}
            className="text-primary font-semibold hover:underline"
          >
            View All &rarr;
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white rounded-lg shadow p-4 animate-pulse h-64" />
            ))}
          </div>
        ) : recentItems.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-10 text-center text-gray-600">
            <Package className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-lg font-medium mb-2">No found items reported yet</p>
            <p className="text-sm mb-4">Found something on campus? Help a fellow student or staff member by reporting it.</p>
            <button
              onClick={() => navigate('/report-found')}
              className="bg-primary text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-blue-900 transition"
            >
              Report a Found Item
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentItems.map((item) => {
              const img = item.photoUrls?.[0] ? fileUrl(item.photoUrls[0]) : null;
              return (
                <div
                  key={item.id}
                  onClick={() => navigate(`/found-items/${item.id}`)}
                  className="bg-white rounded-xl shadow-sm hover:shadow-md transition cursor-pointer overflow-hidden border border-gray-100 flex flex-col"
                >
                  <div className="h-44 bg-gray-100 flex items-center justify-center overflow-hidden">
                    {img ? (
                      <img src={img} alt={item.description} className="w-full h-full object-cover" />
                    ) : (
                      <Package className="w-12 h-12 text-gray-400" />
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <span className="text-xs font-semibold text-primary uppercase tracking-wide mb-1">
                      {CATEGORY_LABELS[item.category] || item.category}
                    </span>
                    <p className="text-gray-800 font-medium line-clamp-2 mb-3 text-sm">
                      {item.description}
                    </p>
                    <div className="mt-auto space-y-1 text-xs text-gray-500">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{item.foundLocation}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        <span>Found {formatDate(item.foundAt)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Three-Step Process */}
      <div className="bg-white py-12">
        <div className="container mx-auto px-4">
          <p className="text-center text-gray-700 mb-8 max-w-xl mx-auto">
            A simple three-step process to help you find your lost items or report something you&apos;ve found.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-primary text-white rounded-xl p-8 text-center">
              <div className="bg-blue-500 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold mb-3">1. Search for Items</h3>
              <p className="text-sm text-blue-100">
                Browse our listings or use advanced filters to find your lost belongings quickly.
              </p>
            </div>

            <div className="bg-primary text-white rounded-xl p-8 text-center">
              <div className="bg-blue-500 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                2
              </div>
              <h3 className="text-xl font-bold mb-3">2. Report Lost or Found</h3>
              <p className="text-sm text-blue-100">
                Submit a detailed report with photos and receive automatic match notifications.
              </p>
            </div>

            <div className="bg-primary text-white rounded-xl p-8 text-center">
              <div className="bg-blue-500 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                3
              </div>
              <h3 className="text-xl font-bold mb-3">3. Verify &amp; Claim</h3>
              <p className="text-sm text-blue-100">
                Prove ownership securely, get admin approval, and schedule a convenient pickup time.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-primary text-white py-14">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-3">
            Ready to Find Your Lost Item or Report a Find?
          </h2>
          <p className="mb-8 text-blue-100">
            Join the OUSL community in keeping our campus a place where lost items find their way home.
          </p>

          <div className="flex gap-4 justify-center flex-wrap">
            <button
              onClick={() => navigate('/search')}
              className="bg-secondary text-white px-7 py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
            >
              Start Searching
            </button>
            <button
              onClick={() => navigate('/report-found')}
              className="bg-white text-primary px-7 py-3 rounded-lg font-semibold hover:bg-gray-100 transition"
            >
              Report Found Item
            </button>
            <button
              onClick={() => navigate('/report-lost')}
              className="border border-white text-white px-7 py-3 rounded-lg font-semibold hover:bg-white/10 transition"
            >
              Report Lost Item
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
