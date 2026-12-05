package com.lms_erp.sales.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.List;

@Getter
@AllArgsConstructor
public class SalesStudentPageResponse {

    // Paginated Sales student response
    private List<SalesStudentResponse> students;

    private int page;

    private int size;

    private long totalElements;

    private int totalPages;
}