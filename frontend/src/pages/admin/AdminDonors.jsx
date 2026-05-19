import { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import {
  Users,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  Filter,
  Eye,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Droplet,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

const AdminDonors = () => {
  const [donors, setDonors] = useState([]);
  const [filteredDonors, setFilteredDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedDonor, setSelectedDonor] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectionModal, setShowRejectionModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchDonors = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      if (!token) {
        window.location.href = "/login";
        return;
      }

      const endpoint = statusFilter === "all" 
        ? "/api/admin/donors/all" 
        : `/api/admin/donors/all?status=${statusFilter}`;

      const res = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!res.ok) throw new Error("Failed to fetch donors");

      const data = await res.json();
      setDonors(data.donors || []);
      setFilteredDonors(data.donors || []);
    } catch (err) {
      console.error("Error fetching donors:", err);
      toast.error("Failed to load donors");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonors();
  }, [statusFilter]);

  useEffect(() => {
    const filtered = donors.filter((donor) => {
      const matchesSearch = 
        donor.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        donor.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        donor.phone?.includes(searchTerm) ||
        donor.bloodGroup?.toLowerCase().includes(searchTerm.toLowerCase());
      
      return matchesSearch;
    });
    setFilteredDonors(filtered);
  }, [searchTerm, donors]);

  const handleApprove = async (donorId) => {
    try {
      setActionLoading(true);
      const token = localStorage.getItem("token");
      
      const res = await fetch(`/api/admin/donor/approve/${donorId}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!res.ok) throw new Error("Failed to approve donor");

      toast.success("Donor approved successfully!");
      fetchDonors();
      setShowDetails(false);
    } catch (err) {
      console.error("Error approving donor:", err);
      toast.error("Failed to approve donor");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (donorId) => {
    if (!rejectionReason.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }

    try {
      setActionLoading(true);
      const token = localStorage.getItem("token");
      
      const res = await fetch(`/api/admin/donor/reject/${donorId}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ rejectionReason }),
      });

      if (!res.ok) throw new Error("Failed to reject donor");

      toast.success("Donor rejected successfully!");
      fetchDonors();
      setShowRejectionModal(false);
      setShowDetails(false);
      setRejectionReason("");
    } catch (err) {
      console.error("Error rejecting donor:", err);
      toast.error("Failed to reject donor");
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: {
        bg: "bg-amber-100",
        text: "text-amber-800",
        icon: <Clock className="w-3 h-3" />,
        label: "Pending",
      },
      approved: {
        bg: "bg-green-100",
        text: "text-green-800",
        icon: <CheckCircle className="w-3 h-3" />,
        label: "Approved",
      },
      rejected: {
        bg: "bg-red-100",
        text: "text-red-800",
        icon: <XCircle className="w-3 h-3" />,
        label: "Rejected",
      },
    };

    const config = statusConfig[status] || statusConfig.pending;

    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        {config.icon}
        {config.label}
      </span>
    );
  };

  const DonorDetailsModal = () => {
    if (!showDetails || !selectedDonor) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-xl font-semibold text-gray-800">Donor Details</h3>
                <p className="text-gray-600 mt-1">Review donor information and take action</p>
              </div>
              <button
                onClick={() => setShowDetails(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>
          </div>

          <div className="p-6">
            {/* Status Badge */}
            <div className="mb-6">
              {getStatusBadge(selectedDonor.status)}
            </div>

            {/* Personal Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Personal Information
                </h4>
                <div className="space-y-2">
                  <div className="flex">
                    <span className="text-gray-600 w-24">Name:</span>
                    <span className="font-medium">{selectedDonor.fullName}</span>
                  </div>
                  <div className="flex">
                    <span className="text-gray-600 w-24">Email:</span>
                    <span className="font-medium flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      {selectedDonor.email}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="text-gray-600 w-24">Phone:</span>
                    <span className="font-medium flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {selectedDonor.phone}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="text-gray-600 w-24">Age:</span>
                    <span className="font-medium">{selectedDonor.age} years</span>
                  </div>
                  <div className="flex">
                    <span className="text-gray-600 w-24">Gender:</span>
                    <span className="font-medium">{selectedDonor.gender}</span>
                  </div>
                  <div className="flex">
                    <span className="text-gray-600 w-24">Weight:</span>
                    <span className="font-medium">{selectedDonor.weight} kg</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Droplet className="w-4 h-4" />
                  Blood Information
                </h4>
                <div className="space-y-2">
                  <div className="flex">
                    <span className="text-gray-600 w-24">Blood Group:</span>
                    <span className="font-medium text-red-600 font-bold">
                      {selectedDonor.bloodGroup}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="text-gray-600 w-24">Last Donation:</span>
                    <span className="font-medium">
                      {selectedDonor.lastDonationDate 
                        ? new Date(selectedDonor.lastDonationDate).toLocaleDateString()
                        : "Never"}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="text-gray-600 w-24">Total Donations:</span>
                    <span className="font-medium">
                      {selectedDonor.donationHistory?.length || 0}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Address Information */}
            <div className="mb-6">
              <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Address Information
              </h4>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-gray-700">
                  {selectedDonor.address?.street},<br />
                  {selectedDonor.address?.city}, {selectedDonor.address?.state} - {selectedDonor.address?.pincode}
                </p>
              </div>
            </div>

            {/* Registration Information */}
            <div className="mb-6">
              <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Registration Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex">
                  <span className="text-gray-600 w-24">Registered:</span>
                  <span className="font-medium">
                    {new Date(selectedDonor.createdAt).toLocaleDateString()}
                  </span>
                </div>
                {selectedDonor.approvedAt && (
                  <div className="flex">
                    <span className="text-gray-600 w-24">Approved:</span>
                    <span className="font-medium">
                      {new Date(selectedDonor.approvedAt).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Rejection Reason */}
            {selectedDonor.status === "rejected" && selectedDonor.rejectionReason && (
              <div className="mb-6">
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Rejection Reason
                </h4>
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-800">{selectedDonor.rejectionReason}</p>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            {selectedDonor.status === "pending" && (
              <div className="flex gap-3">
                <button
                  onClick={() => handleApprove(selectedDonor._id)}
                  disabled={actionLoading}
                  className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  {actionLoading ? "Approving..." : "Approve Donor"}
                </button>
                <button
                  onClick={() => setShowRejectionModal(true)}
                  disabled={actionLoading}
                  className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <XCircle className="w-4 h-4" />
                  Reject Donor
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const RejectionModal = () => {
    if (!showRejectionModal || !selectedDonor) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl max-w-md w-full">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-gray-800">Reject Donor</h3>
          <p className="text-gray-600 mt-1">Please provide a reason for rejection</p>
        </div>
        <div className="p-6">
          <textarea
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Enter rejection reason..."
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none resize-none"
            rows="4"
          />
          <div className="flex gap-3 mt-4">
            <button
              type="button"
              onClick={() => {
                setShowRejectionModal(false);
                setRejectionReason("");
              }}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2 px-4 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => handleReject(selectedDonor._id)}
              disabled={actionLoading || !rejectionReason.trim()}
              className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white py-2 px-4 rounded-lg transition-colors"
            >
              {actionLoading ? "Rejecting..." : "Confirm Rejection"}
            </button>
          </div>
        </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-pulse mb-4">
            <Users className="w-12 h-12 text-red-500 mx-auto" />
          </div>
          <h2 className="text-xl font-semibold text-gray-700 mb-2">
            Loading Donors
          </h2>
          <p className="text-gray-500">Retrieving donor information...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-red-100 rounded-xl">
                <Users className="w-8 h-8 text-red-600" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-800">Donor Management</h1>
                <p className="text-gray-600 mt-1">Approve and manage blood donor registrations</p>
              </div>
            </div>

            <button
              onClick={fetchDonors}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-red-200 rounded-lg text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search donors by name, email, phone, or blood group..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-600" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
              >
                <option value="all">All Donors</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
        </div>

        {/* Donors Table */}
        <div className="bg-white rounded-2xl shadow-lg border border-red-100 overflow-hidden">
          {filteredDonors.length === 0 ? (
            <div className="p-12 text-center">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-800 mb-2">
                {searchTerm ? "No donors found" : "No donors available"}
              </h3>
              <p className="text-gray-600">
                {searchTerm 
                  ? "Try adjusting your search terms"
                  : "No donor registrations match the current filter"}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Donor
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Contact
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Blood Info
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Location
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredDonors.map((donor) => (
                    <tr key={donor._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10 bg-red-100 rounded-full flex items-center justify-center">
                            <Users className="w-5 h-5 text-red-600" />
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {donor.fullName}
                            </div>
                            <div className="text-sm text-gray-500">
                              Age: {donor.age}, {donor.gender}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 flex items-center gap-1">
                          <Mail className="w-3 h-3 text-gray-400" />
                          {donor.email}
                        </div>
                        <div className="text-sm text-gray-500 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-gray-400" />
                          {donor.phone}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-red-600">
                          {donor.bloodGroup}
                        </div>
                        <div className="text-sm text-gray-500">
                          {donor.donationHistory?.length || 0} donations
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-gray-400" />
                          {donor.address?.city}, {donor.address?.state}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(donor.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => {
                            setSelectedDonor(donor);
                            setShowDetails(true);
                          }}
                          className="text-red-600 hover:text-red-900 flex items-center gap-1"
                        >
                          <Eye className="w-4 h-4" />
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <DonorDetailsModal />
      <RejectionModal />
    </div>
  );
};

export default AdminDonors;
