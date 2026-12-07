import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, X, CheckCircle } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { CATEGORIES } from '../../constants';

const ReportLostItem = () => {
  const [formData, setFormData] = useState({
    category: '',
    description: '',
    location: '',
    date: '',
    time: '',
    serialNumberOrMarkings: '',
    distinguishingFeatures: '',
    estimatedValue: '',
    rewardAmount: '',
  });
  const [photos, setPhotos] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdReport, setCreatedReport] = useState(null);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    setError('');

    if (photos.length + files.length > 3) {
      setError('Maximum 3 photos allowed');
      return;
    }

    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Each photo must be less than 5MB');
        return;
      }
    }

    setPhotos((prev) => [...prev, ...files]);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviews((prev) => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (index) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.description.trim().length < 20) {
      setError('Description must be at least 20 characters');
      return;
    }

    setLoading(true);
    const fd = new FormData();
    fd.append('category', formData.category);
    fd.append('description', formData.description.trim());
    fd.append('lostLocation', formData.location.trim());
    fd.append('lostDate', formData.date);
    if (formData.time) fd.append('lostTime', formData.time);
    if (formData.serialNumberOrMarkings.trim()) {
      fd.append('serialNumberOrMarkings', formData.serialNumberOrMarkings.trim());
    }
    if (formData.distinguishingFeatures.trim()) {
      fd.append('distinguishingFeatures', formData.distinguishingFeatures.trim());
    }
    if (formData.estimatedValue !== '') fd.append('estimatedValue', formData.estimatedValue);
    if (formData.rewardAmount !== '') fd.append('rewardAmount', formData.rewardAmount);
    photos.forEach((photo) => fd.append('photos', photo));

    try {
      const response = await api.post('/lost-items', fd);
      setCreatedReport(response.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to submit lost item report'));
    } finally {
      setLoading(false);
    }
  };

  if (createdReport) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-lg mx-auto bg-white rounded-xl shadow-md p-8 text-center">
          <CheckCircle className="w-14 h-14 text-green-600 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Lost Item Report Submitted</h1>
          <p className="text-gray-600 mb-4">
            Your unique tracking number is{' '}
            <span className="font-mono font-bold text-primary">{createdReport.trackingNumber}</span>.
          </p>
          {createdReport.matchCount > 0 && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg p-3 mb-5 text-sm">
              We already found <strong>{createdReport.matchCount}</strong> potential match(es) for your item!
            </div>
          )}
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => navigate('/my-items?tab=lost')}
              className="bg-primary text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-blue-900 transition"
            >
              View My Lost Reports
            </button>
            <button
              onClick={() => navigate('/search')}
              className="border border-primary text-primary px-6 py-2.5 rounded-lg font-semibold hover:bg-blue-50 transition"
            >
              Search Found Items
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-2xl">
        <h1 className="text-3xl font-bold text-primary mb-2">Report Lost Item</h1>
        <p className="text-gray-600 mb-6">
          Provide accurate details so our matching system can alert you when a similar item is found.
        </p>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-md p-6 space-y-6">
          <div>
            <label htmlFor="lost-category" className="block text-gray-700 font-semibold mb-2">
              Category *
            </label>
            <select
              id="lost-category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              required
            >
              <option value="">Select a category</option>
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="lost-description" className="block text-gray-700 font-semibold mb-2">
              Description * (minimum 20 characters)
            </label>
            <textarea
              id="lost-description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={4}
              placeholder="Brand, color, model, contents, or any helpful details..."
              required
              minLength={20}
            />
            <p className="text-xs text-gray-500 mt-1">
              {formData.description.trim().length} / 20 characters
            </p>
          </div>

          <div>
            <label htmlFor="lost-location" className="block text-gray-700 font-semibold mb-2">
              Lost Location *
            </label>
            <input
              id="lost-location"
              type="text"
              name="location"
              value={formData.location}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Main Library, 2nd Floor"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="lost-date" className="block text-gray-700 font-semibold mb-2">
                Date Lost *
              </label>
              <input
                id="lost-date"
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label htmlFor="lost-time" className="block text-gray-700 font-semibold mb-2">
                Approximate Time
              </label>
              <input
                id="lost-time"
                type="time"
                name="time"
                value={formData.time}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Optional Additional Details (SRS 3.2.2) */}
          <div className="border-t border-gray-200 pt-5 space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">Additional Identification Details (Optional)</h2>

            <div>
              <label htmlFor="lost-serial" className="block text-gray-700 font-medium mb-1">
                Serial Number or Unique Markings
              </label>
              <input
                id="lost-serial"
                type="text"
                name="serialNumberOrMarkings"
                value={formData.serialNumberOrMarkings}
                onChange={handleChange}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Serial #ABC12345, engraved initials"
              />
            </div>

            <div>
              <label htmlFor="lost-features" className="block text-gray-700 font-medium mb-1">
                Distinguishing Features
              </label>
              <textarea
                id="lost-features"
                name="distinguishingFeatures"
                value={formData.distinguishingFeatures}
                onChange={handleChange}
                rows={2}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Stickers, scratches, custom case, keychain..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="lost-value" className="block text-gray-700 font-medium mb-1">
                  Estimated Value (LKR)
                </label>
                <input
                  id="lost-value"
                  type="number"
                  min="0"
                  step="any"
                  name="estimatedValue"
                  value={formData.estimatedValue}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., 15000"
                />
              </div>
              <div>
                <label htmlFor="lost-reward" className="block text-gray-700 font-medium mb-1">
                  Reward Amount (LKR)
                </label>
                <input
                  id="lost-reward"
                  type="number"
                  min="0"
                  step="any"
                  name="rewardAmount"
                  value={formData.rewardAmount}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Optional"
                />
              </div>
            </div>
          </div>

          {/* Photo Upload */}
          <div>
            <label className="block text-gray-700 font-semibold mb-2">
              Photos (0–3 images, max 5MB each)
            </label>

            {previews.length < 3 && (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary transition">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoUpload}
                  className="hidden"
                  id="lost-photo-upload"
                />
                <label htmlFor="lost-photo-upload" className="cursor-pointer block">
                  <Upload className="mx-auto text-gray-400 w-10 h-10 mb-2" />
                  <p className="text-gray-600 text-sm">Click to upload photos ({previews.length}/3)</p>
                </label>
              </div>
            )}

            {previews.length > 0 && (
              <div className="grid grid-cols-3 gap-4 mt-4">
                {previews.map((preview, index) => (
                  <div key={index} className="relative">
                    <img
                      src={preview}
                      alt={`Preview ${index + 1}`}
                      className="w-full h-28 object-cover rounded-lg border"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(index)}
                      aria-label="Remove photo"
                      className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-900 transition disabled:opacity-50"
          >
            {loading ? 'Submitting...' : 'Submit Lost Item Report'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ReportLostItem;
