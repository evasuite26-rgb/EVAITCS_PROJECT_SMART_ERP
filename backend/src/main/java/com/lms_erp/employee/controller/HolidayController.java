package com.lms_erp.employee.controller;

import com.lms_erp.employee.dto.HolidayRequest;
import com.lms_erp.employee.dto.HolidayResponse;
import com.lms_erp.employee.service.HolidayService;

import lombok.RequiredArgsConstructor;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Added by Shweta - 2026-11-23
@RestController
@RequestMapping("/api/holidays")
@RequiredArgsConstructor
public class HolidayController {

    private final HolidayService holidayService;

    // ADMIN ONLY: Create company holiday
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public HolidayResponse createHoliday(
            @RequestBody HolidayRequest request) {

        return holidayService.createHoliday(request);
    }

    // ADMIN ONLY: Update company holiday
    @PutMapping("/{holidayId}")
    @PreAuthorize("hasRole('ADMIN')")
    public HolidayResponse updateHoliday(
            @PathVariable Long holidayId,
            @RequestBody HolidayRequest request) {

        return holidayService.updateHoliday(
                holidayId,
                request
        );
    }

    // All authenticated employees can view holidays.
    @GetMapping("/{holidayId}")
    @PreAuthorize("isAuthenticated()")
    public HolidayResponse getHolidayById(
            @PathVariable Long holidayId) {

        return holidayService.getHolidayById(holidayId);
    }

    // All authenticated employees can view company holidays.
    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public List<HolidayResponse> getAllHolidays() {

        return holidayService.getAllHolidays();
    }

    // ADMIN ONLY: Delete holiday
    @DeleteMapping("/{holidayId}")
    @PreAuthorize("hasRole('ADMIN')")
    public String deleteHoliday(
            @PathVariable Long holidayId) {

        holidayService.deleteHoliday(holidayId);

        return "Holiday deleted successfully";
    }
}