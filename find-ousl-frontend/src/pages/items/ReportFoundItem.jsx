import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, X, CheckCircle } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { CATEGORIES, CONTACT_METHODS } from '../../constants';

const ReportFoundItem = () => {
  const [formData, setFormData] = useState({
    category: '',
    description: '',
    foundLocation: '',
    foundDate: '',
    foundTime: '',
    possessionStatus: 'SELF',
    holdingLocationDetails: '',
    availabilityTimes: '',
    preferredContactMethod: 'EMAIL',
    serialNumberOrMarkings: '',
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
    fd.append('foundLocation', formData.foundLocation.trim());
    fd.append('foundDate', formData.foundDate);
    if (formData.foundTime) fd.append('foundTime', formData.foundTime);
    fd.append('possessionStatus', formData.possessionStatus);
    fd.append('holdingLocationDetails', formData.holdingLocationDetails.trim());
    if (formData.availabilityTimes.trim()) {
      fd.append('availabilityTimes', formData.availabilityTimes.trim());
    }
    fd.append('preferredContactMethod', formData.preferredContactMethod);
    if (formData.serialNumberOrMarkings.trim()) {
      fd.append('serialNumberOrMarkings', formData.serialNumberOrMarkings.trim());
    }
    photos.forEach((photo) => fd.append('photos', photo));

    try {
      const response = await api.post('/found-items', fd);
      setCreatedReport(response.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to submit found item report'));
    } finally {
      setLoading(false);
    }
  };

  if (createdReport) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4">
        <div className="max-w-lg mx-auto bg-white rounded-xl shadow-md p-8 text-center">
          <CheckCircle className="w-14 h-14 text-green-600 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Found Item Reported</h1>
          <p className="text-gray-600 mb-3">
            Tracking number:{' '}
            <span className="font-mono font-bold text-primary">{createdReport.trackingNumber}</span>
          </p>
          <p className="text-sm text-gray-600 mb-6">
            {createdReport.matchCount > 0
              ? `${createdReport.matchCount} potential owner match(es) were detected and notified automatically.`
              : 'The item is now listed for owners to search and claim.'}
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => navigate(`/found-items/${createdReport.id}`)}
              className="bg-primary text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-blue-900 transition"
            >
              View Listing
            </button>
            <button
              onClick={() => navigate('/my-items?tab=found')}
              className="border border-primary text-primary px-6 py-2.5 rounded-lg font-semibold hover:bg-blue-50 transition"
            >
              My Found Items
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-2xl">
        <h1 className="text-3xl font-bold text-primary mb-2">Report Found Item</h1>
        <p className="text-gray-600 mb-6">
          Help reunite a lost item with its owner. The system automatically checks for matching lost reports.
        </p>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-md p-6 space-y-6">
          <div>
            <label htmlFor="found-category" className="block text-gray-700 font-semibold mb-2">
              Category *
            </label>
            <select
              id="found-category"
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
            <label htmlFor="found-description" className="block text-gray-700 font-semibold mb-2">
              Description * (minimum 20 characters)
            </label>
            <textarea
              id="found-description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={4}
              placeholder="Describe the item clearly (leave out private serial numbers if you prefer to put them below)..."
              required
              minLength={20}
            />
            <p className="text-xs text-gray-500 mt-1">
              {formData.description.trim().length} / 20 characters
            </p>
          </div>

          <div>
            <label htmlFor="found-location" className="block text-gray-700 font-semibold mb-2">
              Where Was It Found? *
            </label>
            <input
              id="found-location"
              type="text"
              name="foundLocation"
              value={formData.foundLocation}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Cafeteria, near entrance"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="found-date" className="block text-gray-700 font-semibold mb-2">
                Date Found *
              </label>
              <input
                id="found-date"
                type="date"
                name="foundDate"
                value={formData.foundDate}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label htmlFor="found-time" className="block text-gray-700 font-semibold mb-2">
                Time Found
              </label>
              <input
                id="found-time"
                type="time"
                name="foundTime"
                value={formData.foundTime}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <span className="block text-gray-700 font-semibold mb-2">Current Holding Status *</span>
            <div className="flex flex-col sm:flex-row gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="possessionStatus"
                  value="SELF"
                  checked={formData.possessionStatus === 'SELF'}
                  onChange={handleChange}
                />
                <span>I currently have the item</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="possessionStatus"
                  value="OFFICE"
                  checked={formData.possessionStatus === 'OFFICE'}
                  onChange={handleChange}
                />
                <span>Handed to Lost &amp; Found / Security Office</span>
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="found-holding" className="block text-gray-700 font-semibold mb-2">
              Current Location / Collection Details *
            </label>
            <input
              id="found-holding"
              type="text"
              name="holdingLocationDetails"
              value={formData.holdingLocationDetails}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Security Desk, Block 10 / Room 204 Admin Building"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="found-availability" className="block text-gray-700 font-semibold mb-2">
                Availability Times
              </label>
              <input
                id="found-availability"
                type="text"
                name="availabilityTimes"
                value={formData.availabilityTimes}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Weekdays 9AM - 4PM"
              />
            </div>

            <div>
              <label htmlFor="found-contact" className="block text-gray-700 font-semibold mb-2">
                Preferred Contact Method *
              </label>
              <select
                id="found-contact"
                name="preferredContactMethod"
                value={formData.preferredContactMethod}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                required
              >
                {CONTACT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="found-serial" className="block text-gray-700 font-semibold mb-2">
              Serial Number / Hidden Markings (Optional — hidden from public)
            </label>
            <input
              id="found-serial"
              type="text"
              name="serialNumberOrMarkings"
              value={formData.serialNumberOrMarkings}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Used only by admins and matching engine to verify ownership"
            />
          </div>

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
                  id="found-photo-upload"
                />
                <label htmlFor="found-photo-upload" className="cursor-pointer block">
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
            {loading ? 'Submitting...' : 'Submit Found Item Report'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ReportFoundItem;
