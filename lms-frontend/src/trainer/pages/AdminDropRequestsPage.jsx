
import { useCallback, useEffect, useState } from "react";

import DropRequestTable from "../components/DropRequestTable";
import AssignConsultantModal from "../components/AssignConsultantModal";
import dropRequestService from "../services/dropRequestService";
import { useToast } from "../../shared/components/ToastContext";

import "../styles/dropsRequests.css";

function AdminDropRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showAssignModal, setShowAssignModal] = useState(false);

  const adminEmployeeId = Number(localStorage.getItem("personId"));
  const { showToast } = useToast();

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);

      const response =
          await dropRequestService.getPendingRequests();

      const data = response?.data;
      setRequests(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to load drop requests:", error);

      showToast(
          error?.response?.data?.message ||
          "Failed to load drop requests.",
          "error",
          "Loading Failed"
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const openAssignModal = (request) => {
    setSelectedRequest(request);
    setShowAssignModal(true);
  };

  const closeAssignModal = () => {
    setShowAssignModal(false);
    setSelectedRequest(null);
  };

  const handleAssignmentSuccess = async () => {
    closeAssignModal();
    await loadRequests();
  };

  if (loading) {
    return (
        <div className="page">
          <p>Loading drop requests...</p>
        </div>
    );
  }

  return (
      <div className="page">
        <h2>Pending Drop Requests</h2>

        <DropRequestTable
            requests={requests}
            onAction={openAssignModal}
            actionLabel="View"
        />

        {showAssignModal && selectedRequest && (
            <AssignConsultantModal
                request={selectedRequest}
                adminEmployeeId={adminEmployeeId}
                onClose={closeAssignModal}
                onSuccess={handleAssignmentSuccess}
            />
        )}
      </div>
  );
}

export default AdminDropRequestsPage;
