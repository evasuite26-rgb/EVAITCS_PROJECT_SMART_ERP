package com.lms_erp.sales.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class SalesAssignmentRequest {

    @NotEmpty
    private List<Long> studentPersonIds;

    @NotNull
    private Long salesEmployeePersonId;
}