package com.lms_erp.sales.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.List;

@Getter
@AllArgsConstructor
public class SalesDashboardResponse {

    // Sales Team Lead dashboard statistics
    private long eligibleStudentCount;

    private long unassignedStudentCount;

    private long assignedStudentCount;

    private List<SalesTeamMemberResponse> salesTeam;

    //Sales Employee dashboard statistics
    private long myAssignedStudentCount;

    private long myAvailableCapacity;

    private int myMaxCapacity;

    private List<SalesAssignedStudentResponse> myStudents;

    public SalesDashboardResponse(
            long eligibleStudentCount,
            long unassignedStudentCount,
            long assignedStudentCount,
            List<SalesTeamMemberResponse> salesTeam
    ) {

        this.eligibleStudentCount =
                eligibleStudentCount;

        this.unassignedStudentCount =
                unassignedStudentCount;

        this.assignedStudentCount =
                assignedStudentCount;

        this.salesTeam =
                salesTeam;

        this.myAssignedStudentCount = 0L;

        this.myAvailableCapacity = 0L;

        this.myMaxCapacity = 0;

        this.myStudents = List.of();
    }
}