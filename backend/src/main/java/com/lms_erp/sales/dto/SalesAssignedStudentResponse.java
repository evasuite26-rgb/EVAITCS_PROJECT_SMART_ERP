
package com.lms_erp.sales.dto;

import lombok.Getter;

import java.time.LocalDateTime;
import java.util.List;

// Added by Shweta - Team Lead assigned candidate monitoring
@Getter
public class SalesAssignedStudentResponse {

    private Long studentPersonId;
    private String studentName;
    private LocalDateTime assignedAt;
    private String assignmentStatus;
    private Boolean profileCreated;
    private String salesEmail;
    private String salesPhone;
    private long recruiterCallCount;
    private long assessmentCount;
    private long technicalCount;
    private long managerialCount;
    private long hrCount;
    private long finalCount;
    private Long salesStudentAssignmentId;
    // Team Lead monitoring fields
    private Long salesEmployeePersonId;
    private String salesEmployeeName;
    private long totalInterviews;
    private long completedInterviews;
    private long upcomingInterviews;
    private long feedbackPending;

    // Reuse existing interview response DTO
    private List<SalesInterviewResponse> interviews;

    // Preserve existing Employee dashboard constructor
    public SalesAssignedStudentResponse(
            Long studentPersonId,
            String studentName,
            LocalDateTime assignedAt,
            String assignmentStatus,
            Boolean profileCreated,
            String salesEmail,
            String salesPhone,
            long recruiterCallCount,
            long assessmentCount,
            long technicalCount,
            long managerialCount,
            long hrCount,
            long finalCount
    ) {
        this.studentPersonId = studentPersonId;
        this.studentName = studentName;
        this.assignedAt = assignedAt;
        this.assignmentStatus = assignmentStatus;
        this.profileCreated = profileCreated;
        this.salesEmail = salesEmail;
        this.salesPhone = salesPhone;
        this.recruiterCallCount = recruiterCallCount;
        this.assessmentCount = assessmentCount;
        this.technicalCount = technicalCount;
        this.managerialCount = managerialCount;
        this.hrCount = hrCount;
        this.finalCount = finalCount;
        this.interviews = List.of();
    }

    // Team Lead constructor
    public SalesAssignedStudentResponse(
            Long studentPersonId,
            String studentName,
            LocalDateTime assignedAt,
            String assignmentStatus,
            Boolean profileCreated,
            Long salesEmployeePersonId,
            String salesEmployeeName,
            long recruiterCallCount,
            long assessmentCount,
            long technicalCount,
            long managerialCount,
            long hrCount,
            long finalCount,
            long totalInterviews,
            long completedInterviews,
            long upcomingInterviews,
            long feedbackPending,
            List<SalesInterviewResponse> interviews
    ) {
        this(
                studentPersonId,
                studentName,
                assignedAt,
                assignmentStatus,
                profileCreated,
                null,
                null,
                recruiterCallCount,
                assessmentCount,
                technicalCount,
                managerialCount,
                hrCount,
                finalCount
        );

        this.salesEmployeePersonId = salesEmployeePersonId;
        this.salesEmployeeName = salesEmployeeName;
        this.totalInterviews = totalInterviews;
        this.completedInterviews = completedInterviews;
        this.upcomingInterviews = upcomingInterviews;
        this.feedbackPending = feedbackPending;
        this.interviews = interviews == null ? List.of() : interviews;
    }
    public void setSalesStudentAssignmentId(
            Long salesStudentAssignmentId
    ) {
        this.salesStudentAssignmentId = salesStudentAssignmentId;
    }


}
