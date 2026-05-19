import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast, Toaster } from 'react-hot-toast';
import { AlertCircle, Plus, Calendar, Clock, MapPin, Droplet, Send } from 'lucide-react';

const FacilityDonorRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  
  const [form, setForm] = useState({
    bloodType: '',
    unitsRequired: '',
    urgency: 'Normal',
    notes: ''
  });

  const bloodTypes = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
  const urgencies = ["Normal", "Urgent", "Critical"];

  const fetchRequests = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get('/api/facility/donor-requests', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRequests(res.data.requests);
    } catch (err) {
      toast.error('Failed to load donor requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      await axios.post('/api/facility/donor-requests', form, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Urgent request broadcasted to donors!');
      setForm({ bloodType: '', unitsRequired: '', urgency: 'Normal', notes: '' });
      setShowForm(false);
      fetchRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create request');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <Toaster />
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
              <Droplet className="text-red-500" /> Request Blood Donors
            </h1>
            <p className="text-gray-600 mt-1">Send urgent blood requests directly to local donors.</p>
          </div>
          <button 
            onClick={() => setShowForm(!showForm)}
            className="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-xl font-medium flex items-center gap-2 transition-colors"
          >
            {showForm ? 'Cancel' : <><Plus className="w-5 h-5" /> New Request</>}
          </button>
        </div>

        {showForm && (
          <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4 border-b pb-2">Create Urgent Request</h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Blood Type Needed *</label>
                <select 
                  required
                  value={form.bloodType}
                  onChange={e => setForm({...form, bloodType: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-red-500 outline-none"
                >
                  <option value="">Select Blood Type</option>
                  {bloodTypes.map(type => <option key={type} value={type}>{type}</option>)}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Units Required *</label>
                <input 
                  type="number" required min="1"
                  value={form.unitsRequired}
                  onChange={e => setForm({...form, unitsRequired: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-red-500 outline-none"
                  placeholder="e.g. 5"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Urgency Level</label>
                <select 
                  value={form.urgency}
                  onChange={e => setForm({...form, urgency: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-red-500 outline-none"
                >
                  {urgencies.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Additional Notes</label>
                <textarea 
                  value={form.notes}
                  onChange={e => setForm({...form, notes: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-red-500 outline-none"
                  rows="3"
                  placeholder="Any specific instructions for the donors..."
                ></textarea>
              </div>

              <div className="md:col-span-2 flex justify-end">
                <button type="submit" className="bg-red-600 hover:bg-red-700 text-white px-6 py-2.5 rounded-xl font-medium flex items-center gap-2">
                  <Send className="w-4 h-4" /> Send Request
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <h2 className="text-xl font-semibold text-gray-800">Your Active Requests</h2>
          </div>
          
          {loading ? (
            <div className="p-8 text-center text-gray-500">Loading requests...</div>
          ) : requests.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p>You have not broadcasted any urgent requests.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="px-6 py-4 font-medium">Blood Type</th>
                    <th className="px-6 py-4 font-medium">Urgency</th>
                    <th className="px-6 py-4 font-medium">Units Requested</th>
                    <th className="px-6 py-4 font-medium">Scheduled Donors</th>
                    <th className="px-6 py-4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {requests.map(req => (
                    <tr key={req._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <span className="font-bold text-red-600 bg-red-50 px-3 py-1 rounded-full">{req.bloodType}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          req.urgency === 'Critical' ? 'bg-red-100 text-red-700' :
                          req.urgency === 'Urgent' ? 'bg-orange-100 text-orange-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>
                          {req.urgency}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-medium text-gray-800">
                        {req.unitsRequired} Units
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-800">{req.scheduledDonors?.length || 0}</span>
                          <span className="text-sm text-gray-500">donors</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          req.status === 'Open' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                        }`}>
                          {req.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FacilityDonorRequests;
