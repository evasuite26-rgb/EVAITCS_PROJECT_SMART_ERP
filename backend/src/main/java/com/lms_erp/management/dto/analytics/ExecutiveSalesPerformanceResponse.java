package com.lms_erp.management.dto.analytics;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

// Added by Shweta - 2026-11-20
public record ExecutiveSalesPerformanceResponse(

        LocalDate fromDate,
        LocalDate toDate,
        int workingDays,

        LocalDate upcomingFromDate,
        LocalDate upcomingToDate,

        int totalSalesEmployees,

        long totalCompletedInterviewRecords,
        long totalCandidatesInterviewed,
        long totalSelectedInterviews,
        long totalRejectedInterviews,
        long totalPlacements,
        long totalAllTimePlacements,
        long totalUpcomingInterviews,

        List<DailyActivityPoint> dailyActivity,
        List<EmployeePerformance> employees

) {

    public record DailyActivityPoint(
            LocalDate date,
            long completedInterviewRecords,
            long candidatesInterviewed,
            long selectedInterviews,
            long rejectedInterviews,
            long candidateNoShows,
            long placements
    ) {
    }

    public record UpcomingInterview(
            Long interviewId,
            Long candidatePersonId,
            String candidateName,
            String clientCompanyName,
            String roundType,
            LocalDateTime scheduledStart,
            LocalDateTime scheduledEnd
    ) {
    }

    public record Placement(
            Long interviewId,
            Long candidatePersonId,
            String candidateName,
            String clientCompanyName,
            LocalDate offerReceivedDate
    ) {
    }

    public record EmployeePerformance(

            Long personId,
            String employeeCode,
            String employeeName,
            String departmentName,
            String designationName,

            long completedInterviewRecords,
            long uniqueCandidatesInterviewed,

            long selectedInterviews,
            long rejectedInterviews,
            long candidateNoShows,
            long pendingFeedbackCount,

            long placements,
            long allTimePlacedCandidates,
            long upcomingInterviews,

            List<DailyActivityPoint> dailyActivity,
            List<UpcomingInterview> upcomingInterviewDetails,
            List<Placement> placementDetails

    ) {
    }
}