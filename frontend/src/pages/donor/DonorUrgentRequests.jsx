import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast, Toaster } from 'react-hot-toast';
import { AlertCircle, Clock, MapPin, Droplet, Phone, Building2 } from 'lucide-react';

const DonorUrgentRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get('/api/donor/requests', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRequests(res.data.requests);
    } catch (err) {
      toast.error('Failed to load urgent requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleSchedule = async (id) => {
    try {
      const token = localStorage.getItem("token");
      const toastId = toast.loading('Scheduling...');
      await axios.post(`/api/donor/requests/${id}/schedule`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Successfully scheduled to donate!', { id: toastId });
      fetchRequests(); // Refresh list to show updated status
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule donation', { id: toastId });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <Toaster />
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 text-center sm:text-left">
          <h1 className="text-3xl font-bold text-gray-800 flex items-center justify-center sm:justify-start gap-2">
            <AlertCircle className="text-red-600 w-8 h-8" /> Urgent Blood Needs
          </h1>
          <p className="text-gray-600 mt-2 text-lg">Facilities in your area have broadcasted an urgent need for specific blood types.</p>
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
          </div>
        ) : requests.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-12 text-center">
            <Droplet className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-2xl font-semibold text-gray-800 mb-2">No Urgent Requests</h2>
            <p className="text-gray-500">There are currently no open urgent blood requests in your area. Check back later!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {requests.map(req => (
              <div key={req._id} className="bg-white rounded-2xl shadow-lg border border-red-100 overflow-hidden hover:shadow-xl transition-shadow flex flex-col">
                <div className={`p-4 text-white flex justify-between items-center ${
                  req.urgency === 'Critical' ? 'bg-red-600' :
                  req.urgency === 'Urgent' ? 'bg-orange-500' :
                  'bg-blue-600'
                }`}>
                  <span className="font-bold tracking-wide uppercase text-sm">{req.urgency} Need</span>
                  <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-bold">{req.bloodType}</span>
                </div>
                
                <div className="p-6 flex-grow flex flex-col">
                  <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-start gap-2">
                    <Building2 className="w-5 h-5 text-gray-400 mt-1 flex-shrink-0" />
                    {req.facilityId?.name || 'Unknown Facility'}
                  </h3>
                  
                  <div className="space-y-3 mb-6 flex-grow">
                    <div className="flex items-start gap-3 text-sm text-gray-600">
                      <MapPin className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                      <span>{req.facilityId?.address?.street}, {req.facilityId?.address?.city}</span>
                    </div>
                    {req.facilityId?.phone && (
                      <div className="flex items-center gap-3 text-sm text-gray-600">
                        <Phone className="w-4 h-4 text-red-500 flex-shrink-0" />
                        <span>{req.facilityId.phone}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-3 text-sm text-gray-600">
                      <Droplet className="w-4 h-4 text-red-500 flex-shrink-0" />
                      <span><strong>{req.unitsRequired}</strong> Units Requested</span>
                    </div>
                  </div>

                  {req.notes && (
                    <div className="mb-6 p-3 bg-red-50 rounded-lg text-sm text-red-800 italic">
                      "{req.notes}"
                    </div>
                  )}

                  <button 
                    onClick={() => handleSchedule(req._id)}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition-colors mt-auto"
                  >
                    Schedule Donation
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DonorUrgentRequests;
