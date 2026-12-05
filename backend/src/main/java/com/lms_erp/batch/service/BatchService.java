package com.lms_erp.batch.service;

import com.lms_erp.batch.dto.*;
import com.lms_erp.employee.dto.CounsellorDropdownResponse;
import com.lms_erp.program.entity.Program;
import com.lms_erp.trainer.dto.TrainerDropdownResponse;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public interface BatchService {

    // =====================================================
    // CREATE BATCH
    // =====================================================

    BatchResponse createBatch(
            BatchCreateRequest request
    );


    // =====================================================
    // GENERATE BATCH CODE
    // =====================================================

    String generateBatchCode(
            Long programId
    );


    // =====================================================
    // GET ALL PROGRAMS
    // =====================================================

    List<Program> getAllPrograms();


    // =====================================================
    // GET ALL BATCHES
    // =====================================================

    List<BatchResponse> getAllBatches();


    // =====================================================
    // DELETE BATCH
    // =====================================================

    void deleteBatch(
            Long batchId
    );


    // =====================================================
    // ASSIGN TRAINER
    // =====================================================

    void assignTrainer(
            AssignTrainerRequest request
    );


    // =====================================================
    // GET BATCH DETAILS
    // =====================================================

    BatchDetailsResponse getBatchDetails(
            Long batchId
    );


    // =====================================================
    // UPDATE BATCH
    // =====================================================

    BatchResponse updateBatch(
            Long batchId,
            UpdateBatchRequest request
    );


    // =====================================================
    // DASHBOARD
    // =====================================================

    Map<String, Integer> getBatchDashboard();


    // =====================================================
    // DASHBOARD RESPONSE
    // =====================================================

    BatchDashboardResponse getDashboard();


    // =====================================================
    // GET ALL TRAINERS
    // =====================================================

    List<TrainerDropdownResponse> getAllTrainers();


    // =====================================================
    // GET ALL COUNSELLORS
    // =====================================================

    List<CounsellorDropdownResponse> getCounsellors();


    // =====================================================
    // GET AVAILABLE TRAINERS
    // =====================================================

    List<TrainerDropdownResponse> getAvailableTrainers();


    // =====================================================
    // GET AVAILABLE TRAINERS FOR EDIT
    // =====================================================

    List<TrainerDropdownResponse> getAvailableTrainersForEdit(
            Long batchId
    );
    // =====================================================
// GET AVAILABLE TRAINERS BY DATE
// =====================================================

    List<TrainerDropdownResponse> getAvailableTrainersByDate(
            LocalDate startDate,
            LocalDate endDate
    );
}