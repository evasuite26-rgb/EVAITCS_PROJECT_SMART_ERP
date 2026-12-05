package com.lms_erp.sales.service;

import com.lms_erp.sales.dto.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface SalesService {

    // Sales Team Lead dashboard
    SalesDashboardResponse getDashboard();

    // Sales eligible student list
    SalesStudentPageResponse getEligibleStudents(
            String search,
            int page,
            int size
    );

    // Sales team capacity list
    java.util.List<SalesTeamMemberResponse> getSalesTeam();

    // Assign completed students to Sales employee
    SalesAssignmentResponse assignStudents(
            SalesAssignmentRequest request
    );
    //Sales Employee dashboard
    SalesDashboardResponse getEmployeeDashboard();

    SalesStudentProfileResponse getStudentSalesProfile(
            Long studentPersonId
    );

    SalesStudentProfileResponse createStudentSalesProfile(
            Long studentPersonId,
            SalesStudentProfileRequest request,
            org.springframework.web.multipart.MultipartFile resume
    );

    SalesStudentProfileResponse updateStudentSalesProfile(
            Long studentPersonId,
            SalesStudentProfileRequest request,
            org.springframework.web.multipart.MultipartFile resume
    );

    SalesInterviewAvailabilityResponse getInterviewAvailability(
            java.time.LocalDate date
    );

    SalesInterviewResponse scheduleInterview(
            SalesInterviewRequest request
    );

    List<SalesInterviewResponse> getStudentInterviewHistory(
            Long studentPersonId
    );

    SalesInterviewResponse completeInterview(
            Long interviewId,
            com.lms_erp.sales.enums.SalesInterviewResult result
    );

    void cancelInterview(
            Long interviewId
    );

    // Added by Shweta - Sales ID proof upload
    SalesStudentProfileResponse uploadStudentIdProof(
            Long studentPersonId,
            MultipartFile file
    );

    // Added by Shweta - Sales contact-only update
    SalesStudentProfileResponse updateStudentSalesContact(
            Long studentPersonId,
            SalesStudentContactRequest request
    );
    // Added by Shweta - View Sales student resume
    org.springframework.http.ResponseEntity<byte[]> viewStudentSalesResume(
            Long studentPersonId
    );
    ResponseEntity<byte[]> viewStudentSalesIdProof(Long studentPersonId);


    // Added by Shweta - Team Lead assigned candidate monitoring
    List<SalesAssignedStudentResponse> getTeamLeadAssignedCandidates();


    // Added by Shweta - Admin Sales candidate history
    List<SalesAssignedStudentResponse> getAdminAssignedCandidates(
            Long salesPersonId
    );

    // Added by Shweta - Admin read-only Sales interview history
    List<SalesInterviewResponse> getAdminStudentInterviewHistory(
            Long salesPersonId,
            Long studentPersonId
    );
    // Added by Shweta - 2026-10-26
    List<SalesAssignedStudentResponse> getAdminInactiveCandidates(
            Long salesPersonId
    );
    // Added by Shweta - 2026-10-26
    List<SalesInterviewResponse> getAdminAssignmentInterviewHistory(
            Long salesPersonId,
            Long assignmentId
    );

    // Added by Shweta - 2026-10-27
    List<java.util.Map<String, Object>> getPendingBatchHandovers();

    List<java.util.Map<String, Object>> getAssignedBatchHandovers();

    List<java.util.Map<String, Object>> getBatchHandoverTeamLeads();

    void assignBatchToTeamLead(
            Long batchId,
            Long teamLeadPersonId
    );
}