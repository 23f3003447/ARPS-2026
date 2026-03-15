import React, { useState } from "react";
import {
  Users,
  CheckCircle,
  Clock,
  FileText,
  Download,
  UploadCloud,
  Search,
  User,
  FileUp,
  X,
  Filter,
  FileSpreadsheet,
} from "lucide-react";

const VisaDepartmentDashboard = () => {
  // --- 1. DUMMY DATA FOR STATS ---
  const stats = {
    totalApplied: 450,
    approved: 320,
    pending: 130,
  };

  // --- 2. DUMMY DATA FOR TABLE ---
  const [participants, setParticipants] = useState([
    {
      id: 1,
      badgeId: "ARPS2026-0578",
      name: "Rajesh Sharma",
      photoUrl: null,
      country: "United Arab Emirates",
      pranth: "UAE Utharam",
      passportStatus: "Uploaded",
      visaStatus: "Pending", // 🟠 Pending
    },
    {
      id: 2,
      badgeId: "ARPS2026-0579",
      name: "Amit Patel",
      photoUrl: "https://i.pravatar.cc/150?img=11",
      country: "United Kingdom",
      pranth: "UK Dakshin",
      passportStatus: "Uploaded",
      visaStatus: "Approved", // 🟢 Approved
    },
    {
      id: 3,
      badgeId: "ARPS2026-0580",
      name: "Suresh Kumar",
      photoUrl: null,
      country: "Oman",
      pranth: "Oman Kendriya",
      passportStatus: "Missing",
      visaStatus: "Completed", // 🔵 Completed
    },
  ]);

  // --- 3. UI STATE ---
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Modal State
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [selectedParticipant, setSelectedParticipant] = useState(null);
  const [visaFile, setVisaFile] = useState(null);

  // --- 4. FILTERING LOGIC ---
  const filteredParticipants = participants.filter((p) => {
    // 1. Check Search Term
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.badgeId.toLowerCase().includes(searchTerm.toLowerCase());

    // 2. Check EXACT Status match (Pending, Approved, Completed)
    const matchesStatus =
      statusFilter === "All" || p.visaStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // --- ACTION HANDLERS ---
  const handleDownloadPassport = (name) => {
    alert(`Downloading Passport for ${name}...`);
  };

  const handleDownloadPhoto = (name) => {
    alert(`Downloading Profile Photo for ${name}...`);
  };

  const handleExportTable = () => {
    alert(`Exporting ${filteredParticipants.length} records to Excel/CSV...`);
  };

  const openUploadModal = (participant) => {
    setSelectedParticipant(participant);
    setUploadModalOpen(true);
  };

  const handleVisaUploadSubmit = (e) => {
    e.preventDefault();
    if (!visaFile) return;

    alert(`Successfully uploaded visa for ${selectedParticipant.name}`);

    // Update local state to show 'Completed' once the visa is uploaded
    setParticipants((prev) =>
      prev.map((p) =>
        p.id === selectedParticipant.id ? { ...p, visaStatus: "Completed" } : p,
      ),
    );

    setUploadModalOpen(false);
    setVisaFile(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* HEADER */}
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Visa Department</h1>
          <p className="text-sm text-slate-500">
            Manage participant documents and visa approvals.
          </p>
        </div>

        {/* ========================================== */}
        {/* 📊 TOP STATS CARDS */}
        {/* ========================================== */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            icon={<FileText size={24} className="text-blue-600" />}
            title="Total Applied"
            value={stats.totalApplied}
            bg="bg-blue-50"
            borderColor="border-blue-200"
          />
          <StatCard
            icon={<Clock size={24} className="text-orange-600" />}
            title="Visas Pending"
            value={stats.pending}
            bg="bg-orange-50"
            borderColor="border-orange-200"
          />
          <StatCard
            icon={<CheckCircle size={24} className="text-green-600" />}
            title="Visas Approved"
            value={stats.approved}
            bg="bg-green-50"
            borderColor="border-green-200"
          />
        </div>

        {/* ========================================== */}
        {/* 📋 DATA TABLE SECTION */}
        {/* ========================================== */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {/* Table Toolbar */}
          <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 whitespace-nowrap">
              <Users size={20} className="text-indigo-600" /> Participant
              Directory
            </h2>

            {/* Toolbar Actions */}
            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
              {/* Search */}
              <div className="relative w-full sm:w-64">
                <Search
                  className="absolute left-3 top-2.5 text-slate-400"
                  size={16}
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search name or ID..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              {/* 🎯 UPDATED STATUS FILTER */}
              <div className="relative w-full sm:w-48">
                <Filter
                  className="absolute left-3 top-2.5 text-slate-400"
                  size={16}
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none appearance-none font-medium text-slate-700 cursor-pointer"
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              {/* Export Button */}
              <button
                onClick={handleExportTable}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-sm font-semibold transition-colors shadow-sm"
              >
                <FileSpreadsheet size={16} /> Export
              </button>
            </div>
          </div>

          {/* Responsive Table Wrapper */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1000px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 font-bold">
                  <th className="p-4 pl-6">Participant</th>
                  <th className="p-4">Pranth</th>
                  <th className="p-4 text-center">Passport Status</th>
                  <th className="p-4 text-center">Visa Status</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredParticipants.length > 0 ? (
                  filteredParticipants.map((p) => (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-50 transition-colors group"
                    >
                      {/* 1. Name, Photo, ID */}
                      <td className="p-4 pl-6 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-200 border border-slate-300 overflow-hidden flex items-center justify-center shrink-0">
                          {p.photoUrl ? (
                            <img
                              src={p.photoUrl}
                              alt={p.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User size={20} className="text-slate-400" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-800">
                            {p.name}
                          </p>
                          <p className="text-xs font-medium text-slate-500">
                            {p.badgeId}
                          </p>
                        </div>
                      </td>

                      {/* 2. Pranth & Country */}
                      <td className="p-4">
                        <p className="text-sm font-semibold text-slate-700">
                          {p.pranth}
                        </p>
                        <p className="text-xs text-slate-500">{p.country}</p>
                      </td>

                      {/* 3. Passport Status */}
                      <td className="p-4 text-center">
                        <StatusBadge status={p.passportStatus} />
                      </td>

                      {/* 4. Visa Status */}
                      <td className="p-4 text-center">
                        <StatusBadge status={p.visaStatus} />
                      </td>

                      {/* 5. Action Buttons */}
                      <td className="p-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleDownloadPhoto(p.name)}
                            title="Download Photo"
                            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors border border-transparent hover:border-blue-100"
                          >
                            <User size={18} />
                          </button>
                          <button
                            onClick={() => handleDownloadPassport(p.name)}
                            disabled={p.passportStatus === "Missing"}
                            title="Download Passport"
                            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors border border-transparent hover:border-indigo-100 disabled:opacity-30 disabled:hover:bg-transparent"
                          >
                            <Download size={18} />
                          </button>

                          {/* Upload Visa Button - Disabled if already completed */}
                          <button
                            onClick={() => openUploadModal(p)}
                            disabled={p.visaStatus === "Completed"}
                            title="Upload Issued Visa"
                            className="px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 hover:bg-green-600 hover:text-white rounded-lg transition-colors flex items-center gap-1.5 text-xs font-bold disabled:opacity-50 disabled:hover:bg-green-50 disabled:hover:text-green-700"
                          >
                            <UploadCloud size={14} /> Visa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="5"
                      className="p-8 text-center text-slate-500 font-medium"
                    >
                      No participants found matching the selected filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ========================================== */}
        {/* ⬆️ VISA UPLOAD MODAL */}
        {/* ========================================== */}
        {uploadModalOpen && selectedParticipant && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="flex justify-between items-center p-5 border-b border-slate-100 bg-slate-50">
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                  <FileUp className="text-green-600" size={20} /> Upload Issued
                  Visa
                </h3>
                <button
                  onClick={() => setUploadModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleVisaUploadSubmit} className="p-6">
                <p className="text-sm text-slate-600 mb-4">
                  Uploading visa document for{" "}
                  <strong className="text-slate-800">
                    {selectedParticipant.name}
                  </strong>{" "}
                  ({selectedParticipant.badgeId}).
                </p>

                <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:bg-slate-50 transition-colors cursor-pointer relative">
                  <input
                    type="file"
                    accept=".pdf, .jpg, .jpeg, .png"
                    onChange={(e) => setVisaFile(e.target.files[0])}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    required
                  />
                  <UploadCloud
                    size={32}
                    className="mx-auto text-slate-400 mb-2"
                  />
                  <p className="text-sm font-bold text-slate-700">
                    {visaFile ? visaFile.name : "Click or drag file to upload"}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    PDF, JPG, or PNG (Max 5MB)
                  </p>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setUploadModalOpen(false)}
                    className="px-4 py-2 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-bold text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors flex items-center gap-2"
                  >
                    <CheckCircle size={16} /> Confirm Upload
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// --- Sub Components ---

const StatCard = ({ icon, title, value, bg, borderColor }) => (
  <div
    className={`bg-white rounded-xl shadow-sm border p-6 flex items-center gap-4 ${borderColor}`}
  >
    <div
      className={`w-14 h-14 rounded-full ${bg} flex items-center justify-center shrink-0`}
    >
      {icon}
    </div>
    <div>
      <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
        {title}
      </h3>
      <p className="text-3xl font-black text-slate-800">{value}</p>
    </div>
  </div>
);

// Dynamic Badge Component for Statuses
const StatusBadge = ({ status }) => {
  let color = "bg-slate-100 text-slate-600"; // Default

  if (status === "Approved") {
    color = "bg-green-100 text-green-700 border-green-200";
  } else if (status === "Completed") {
    color = "bg-blue-100 text-blue-700 border-blue-200"; // Unique color for Completed
  } else if (status === "Pending") {
    color = "bg-orange-100 text-orange-700 border-orange-200";
  } else if (status === "Uploaded") {
    color = "bg-emerald-100 text-emerald-700 border-emerald-200";
  } else if (status === "Missing") {
    color = "bg-red-100 text-red-700 border-red-200";
  }

  return (
    <span
      className={`px-2.5 py-1 text-[10px] uppercase tracking-wider font-black rounded-full border ${color} whitespace-nowrap`}
    >
      {status}
    </span>
  );
};

export default VisaDepartmentDashboard;
