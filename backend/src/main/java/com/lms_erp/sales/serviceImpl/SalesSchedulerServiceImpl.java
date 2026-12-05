package com.lms_erp.sales.serviceImpl;

import com.lms_erp.employee.entity.Employee;
import com.lms_erp.employee.repository.EmployeeRepository;
import com.lms_erp.exception.HttpException;
import com.lms_erp.person.entity.Person;
import com.lms_erp.person.repository.PersonRepository;
import com.lms_erp.sales.dto.*;
import com.lms_erp.sales.entity.*;
import com.lms_erp.sales.enums.*;
import com.lms_erp.sales.repository.*;
import com.lms_erp.sales.service.SalesSchedulerService;
import com.lms_erp.security.CurrentUserService;
import com.lms_erp.sales.repository.SalesStudentAssignmentRepository;
import com.lms_erp.sales.enums.SalesAssignmentStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.lms_erp.student.entity.ApplicationStageMaster;
import com.lms_erp.student.entity.StudentApplication;
import com.lms_erp.student.entity.StudentBatch;
import com.lms_erp.student.repository.ApplicationStageRepository;
import com.lms_erp.student.repository.StudentApplicationRepository;
import com.lms_erp.student.repository.StudentBatchRepository;
import com.lms_erp.student.service.StudentStageHistoryService;
import java.time.*;
import java.util.*;


@Service
@RequiredArgsConstructor
@Transactional
public class SalesSchedulerServiceImpl implements SalesSchedulerService {

 private final SalesClientRepository clients;
 private final SalesClientContactRepository contacts;
 private final SalesClientJobRepository jobs;
 private final SalesInterviewRepository interviews;
 private final SalesInterviewSlotHoldRepository holds;
 private final PersonRepository persons;
 private final CurrentUserService currentUser;
 private final SalesStudentAssignmentRepository assignments;
    private final SalesStudentProfileRepository salesStudentProfileRepository;
 private final com.lms_erp.lead.service.NotificationService notificationService;
 private final EmployeeRepository employeeRepository;
 private final ApplicationStageRepository applicationStages;
 private final StudentApplicationRepository studentApplications;
 private final StudentBatchRepository studentBatches;
 private final StudentStageHistoryService studentStageHistoryService;
 private static final ZoneId UTC_ZONE = ZoneOffset.UTC;

 private LocalDateTime roomNow() {
  return LocalDateTime.now(UTC_ZONE);
 }
 private ZoneId resolveTimeZone(String ignoredTimeZone) {
  return UTC_ZONE;
 }

 // Added by Shweta - 2026-10-31
// UTC to UTC is a no-op; retained for existing scheduler conversion calls.
 private LocalDateTime toUtc(LocalDateTime value, ZoneId ignoredZone) {
  return value;
 }

 // Added by Shweta - 2026-10-31
// Convert UTC DATETIME value to requested display timezone.
 private LocalDateTime fromUtc(
         LocalDateTime utcTime,
         ZoneId displayZone
 ) {
  if (utcTime == null) {
   return null;
  }

  return utcTime.atOffset(ZoneOffset.UTC)
          .atZoneSameInstant(displayZone)
          .toLocalDateTime();
 }
 // Added by Shweta - Automatically expire completed slot holds
 @Transactional
 @Scheduled(fixedDelay = 60000)
 public void expireCompletedSlotHolds() {
  holds.expireActiveHolds(roomNow());
 }

 private Long currentPersonId() {
  Long id = currentUser.getCurrentPersonId();
  if (id == null) {
   throw HttpException.unauthorized("Authenticated user not found.");
  }
  return id;
 }

 private Employee currentSalesEmployee() {
  Employee e = currentUser.getCurrentEmployee();
  if (e == null) {
   throw HttpException.unauthorized("Authenticated Sales employee not found.");
  }
  return e;
 }

 private Person person(Long id) {
  return persons.findById(id).orElseThrow(() -> HttpException.notFound("Person not found."));
 }

 private SalesClient client(Long id) {
  return clients.findById(id).orElseThrow(() -> HttpException.notFound("Client not found."));
 }

 private SalesClientContact contact(Long id, Long clientId) {
  if (id == null) {
   return null;
  }
  SalesClientContact c = contacts.findById(id).orElseThrow(() -> HttpException.notFound("Client contact not found."));
  if (!c.getClient().getSalesClientId().equals(clientId)) {
   throw HttpException.badRequest("Contact does not belong to the selected client.");
  }
  return c;
 }

 private SalesClientJob job(Long id, Long clientId) {
  if (id == null) {
   return null;
  }
  SalesClientJob j = jobs.findById(id).orElseThrow(() -> HttpException.notFound("Client job not found."));
  if (!j.getClient().getSalesClientId().equals(clientId)) {
   throw HttpException.badRequest("Job does not belong to the selected client.");
  }
  if (!"OPEN".equals(j.getSalesJobStatus())) {
   throw HttpException.badRequest("Only OPEN client jobs can be selected.");
  }
  return j;
 }
 // Added by Shweta - 2026-11-17
// Return only active employees authorized as Interview Coordinators.
 @Override
 @Transactional(readOnly = true)
 public List<CoordinatorOptionResponse> coordinators() {

  return employeeRepository.findActiveInterviewCoordinators()
          .stream()
          .map(employee -> new CoordinatorOptionResponse(
                  employee.getPersonId(),
                  name(employee.getPerson())
          ))
          .toList();
 }

 @Override
 @Transactional(readOnly = true)
 public List<SalesClientResponse> clients() {
  return clients.findBySalesClientActiveTrueOrderBySalesClientNameAsc().stream()
          .map(this::clientDto)
          .toList();
 }

 @Override
 public SalesClientResponse createClient(SalesClientRequest r) {
  String name = r.name().trim();
  String norm = name.toLowerCase(Locale.ROOT);
  if (clients.findBySalesClientNameNormalized(norm).isPresent()) {
   throw HttpException.conflict("This client already exists.");
  }
  SalesClient c = clients.save(SalesClient.builder()
          .salesClientName(name)
          .salesClientNameNormalized(norm)
          .salesClientLocation(trim(r.location()))
          .salesClientWebsite(trim(r.website()))
          .salesClientActive(true)
          .createdBy(person(currentPersonId()))
          .build());
  return clientDto(c);
 }

 @Override
 @Transactional(readOnly = true)
 public List<SalesClientContactResponse> contacts(Long clientId) {
  client(clientId);
  return contacts.findByClientSalesClientIdAndSalesContactActiveTrueOrderBySalesContactNameAsc(clientId).stream()
          .map(this::contactDto)
          .toList();
 }

 @Override
 public SalesClientContactResponse createContact(SalesClientContactRequest r) {
  SalesClient c = client(r.clientId());
  String email = r.email().trim().toLowerCase(Locale.ROOT);
  if (contacts.existsByClientSalesClientIdAndSalesContactEmailIgnoreCase(r.clientId(), email)) {
   throw HttpException.conflict("This email is already registered for the selected client.");
  }
  return contactDto(contacts.save(SalesClientContact.builder()
          .client(c)
          .salesContactName(r.name().trim())
          .salesContactEmail(email)
          .salesContactPhone(trim(r.phone()))
          .salesContactActive(true)
          .createdBy(person(currentPersonId()))
          .build()));
 }

 @Override
 @Transactional(readOnly = true)
 public List<SalesClientJobResponse> jobs(Long clientId) {
  client(clientId);
  return jobs.findByClientSalesClientIdAndSalesJobStatusOrderBySalesJobTitleAsc(clientId, "OPEN").stream()
          .map(this::jobDto)
          .toList();
 }

 @Override
 @Transactional
 public SalesClientJobResponse createJob(SalesClientJobRequest r) {

  // Added by Shweta - 2026-10-30
  SalesClient client = client(r.clientId());

  String externalJobId = trim(r.externalJobId());

  if (externalJobId != null && !externalJobId.isBlank()) {

   boolean duplicate = jobs
           .findByClientSalesClientIdAndSalesJobStatusOrderBySalesJobTitleAsc(
                   r.clientId(),
                   "OPEN"
           )
           .stream()
           .anyMatch(job ->
                   externalJobId.equalsIgnoreCase(
                           job.getSalesJobId()
                   )
           );

   if (duplicate) {
    throw HttpException.conflict(
            "This external Job ID already exists for this client."
    );
   }
  }

  // Step 1: Save job and obtain database-generated primary key.
  SalesClientJob job = SalesClientJob.builder()
          .client(client)
          .salesJobId(externalJobId)
          .salesJobTitle(r.title().trim())
          .salesJobDescription(trim(r.description()))
          .salesJobStatus("OPEN")
          .createdBy(person(currentPersonId()))
          .build();

  SalesClientJob savedJob = jobs.saveAndFlush(job);

  // Step 2: Generate permanent ERP Job ID.
  Long generatedId = savedJob.getSalesClientJobId();

  if (generatedId == null) {
   throw new IllegalStateException(
           "Database did not generate a Sales Job ID."
   );
  }

  String erpJobCode = "JOB-" + generatedId;

  // Step 3: Persist generated code in the same transaction.
  savedJob.setErpJobCode(erpJobCode);

  SalesClientJob finalJob = jobs.saveAndFlush(savedJob);

  // Step 4: Return complete job details.
  return jobDto(finalJob);
 }

 @Override
 public SalesSchedulerInterviewResponse schedule(SalesSchedulerInterviewRequest r) {

     Employee e = currentSalesEmployee();
     Long sid = e.getPersonId();
     SalesStudentAssignment currentAssignment =
             assignments
                     .findByStudentPersonIdAndSalesEmployeePersonIdAndAssignmentStatus(
                             r.studentPersonId(),
                             sid,
                             SalesAssignmentStatus.ACTIVE
                     )
                     .orElseThrow(() ->
                             HttpException.forbidden(
                                     "This student is not assigned to your Sales account."
                             )
                     );

     Person student = person(r.studentPersonId());
  SalesClient c = client(r.clientId());
  SalesClientContact ct = contact(r.contactId(), r.clientId());
  SalesClientJob j = job(r.clientJobId(), r.clientId());


  validateInterviewRoundHierarchy(
          r.studentPersonId(),
          c.getSalesClientId(),
          j == null ? null : j.getSalesClientJobId(),
          r.roundType()
  );


// Added by Shweta - 2026-10-26
// Old assignment profiles must not authorize new interview scheduling.
     boolean currentProfileExists =
             salesStudentProfileRepository
                     .existsByAssignmentSalesStudentAssignmentId(
                             currentAssignment.getSalesStudentAssignmentId()
                     );

     if (!currentProfileExists
             || Boolean.TRUE.equals(
             currentAssignment.getProfileReconfirmationRequired()
     )) {

         throw HttpException.badRequest(
                 "Please create the fresh Sales profile before scheduling an interview."
         );
     }


     boolean flexible = r.roundType() == SalesInterviewRoundType.RECRUITER_CALL || r.roundType() == SalesInterviewRoundType.ASSESSMENT;
  ZoneId clientZone = resolveTimeZone(r.timeZone());

  LocalDateTime start = toUtc(r.scheduledStart(), clientZone);
  Integer duration = r.durationMinutes();

  if (!flexible && (start == null || duration == null)) {
   throw HttpException.badRequest("Date, start time and duration are required for this round.");
  }

  if (start != null) {
   if (duration == null) {
    duration = 60;
   }
   // Added by Shweta - Validate scheduled time against US Eastern time
   if (!start.isAfter(roomNow())) {
    throw HttpException.badRequest(
            "Interview must be scheduled for a future time."
    );
   }
   LocalDateTime end = start.plusMinutes(duration);

   if (interviews.existsSalesPersonConflict(sid, start, end, SalesInterviewStatus.SCHEDULED)) {
    throw HttpException.conflict("You already have an interview overlapping this time.");
   }
// Added by Shweta - 21 Oct 2026: Validate scheduled interview room conflicts
   boolean inPerson = r.interviewMode() == SalesInterviewMode.IN_PERSON;

   LocalDateTime roomConflictStart = inPerson
           ? start.minusMinutes(15)
           : start;

   LocalDateTime roomConflictEnd = inPerson
           ? end.plusMinutes(15)
           : end;

   if (interviews.existsRoomConflict(
           roomConflictStart,
           roomConflictEnd,
           List.of(SalesInterviewStatus.SCHEDULED))) {
    throw HttpException.conflict(
            "This time conflicts with an already scheduled interview. " +
                    "Please choose another date or time."
    );
   }
   // When confirming a held slot, that hold (and its sibling alternates) must not block itself.
   final Long confirmingHoldId = r.slotHoldId();
   final String confirmingGroup = confirmingHoldId == null ? null
           : holds.findById(confirmingHoldId).map(SalesInterviewSlotHold::getHoldGroupId).orElse(null);
   // Added by Shweta - 21 Oct 2026: Check active holds without blocking the selected hold group
   boolean holdBlocks = holds.findActiveOverlapping(
                   inPerson ? start.minusMinutes(15) : start,
                   inPerson ? end.plusMinutes(15) : end)
           .stream()
           .anyMatch(h ->
                   !Objects.equals(
                           h.getSalesInterviewSlotHoldId(),
                           confirmingHoldId
                   )
                           && (
                           confirmingGroup == null
                                   || !confirmingGroup.equals(h.getHoldGroupId())
                   )
           );

   if (holdBlocks) {
    throw HttpException.conflict(
            "This time overlaps an active slot hold. " +
                    "Please choose another date or time."
    );
   }
  }

  SalesInterview i = SalesInterview.builder()
          .student(student)
          .salesPerson(e.getPerson())
          .assignment(currentAssignment)
          .clientCompanyName(c.getSalesClientName())
          .client(c)
          .contact(ct)
          .clientJob(j)
          .roundType(r.roundType())
          // Added by Shweta - Coordinator assigned later by Team Lead
          .interviewCoordinator(null)
          .interviewMode(r.interviewMode())
          .scheduledStart(start)
          .scheduledEnd(start == null ? null : start.plusMinutes(duration))
          .durationMinutes(duration)
          .interviewNotes(trim(r.notes()))
          .meetingLink(trim(r.meetingLink()))
          .status(SalesInterviewStatus.SCHEDULED)
          .result("PENDING")
          .build();

  SalesInterview saved = interviews.save(i);
  // Added by Shweta - Notify student after interview is saved
  notificationService.notifyStudentInterviewScheduled(saved);

  if (r.slotHoldId() != null) {
   SalesInterviewSlotHold h = holds.findById(r.slotHoldId()).orElseThrow(() -> HttpException.notFound("Slot hold not found."));
   if (!"ACTIVE".equals(h.getHoldStatus())) {
    throw HttpException.badRequest("Only an active hold can be converted.");
   }
   if (!h.getSalesPerson().getPersonId().equals(sid)) {
    throw HttpException.forbidden("You can only convert your own hold.");
   }
   if (start == null || !h.getSlotStart().equals(start) || !h.getSlotEnd().equals(saved.getScheduledEnd())) {
    throw HttpException.badRequest("Interview time must exactly match the selected hold.");
   }
   h.setHoldStatus("CONVERTED");
   h.setConvertedInterview(saved);
   holds.save(h);
   // The recruiter picked this slot, so the other alternates of the same request are no longer needed.
   if (h.getHoldGroupId() != null) {
    holds.findByHoldGroupIdAndHoldStatus(h.getHoldGroupId(), "ACTIVE").forEach(sibling -> {
     sibling.setHoldStatus("RELEASED");
     sibling.setReleasedBy(e.getPerson());
     sibling.setReleaseReason("Another slot of the same request was confirmed.");
     sibling.setReleasedAt(roomNow());
     holds.save(sibling);
    });
   }
  }
  return interviewDto(saved);
 }
 // Added by Shweta - 2026-10-31
 @Override
 @Transactional(readOnly = true)
 public List<SalesSchedulerInterviewResponse> calendar(
         LocalDate from,
         LocalDate to,
         String timeZone
 ) {
  currentSalesEmployee();

  if (from == null
          || to == null
          || to.isBefore(from)
          || to.isAfter(from.plusDays(6))) {
   throw HttpException.badRequest(
           "Select a valid calendar range of up to 7 days."
   );
  }

  ZoneId displayZone = resolveTimeZone(timeZone);

  LocalDateTime dayStartUtc = toUtc(
          from.atStartOfDay(),
          displayZone
  );

  LocalDateTime dayEndUtc = toUtc(
          to.plusDays(1).atStartOfDay(),
          displayZone
  );

  return interviews.findInterviewsForDay(
                  dayStartUtc,
                  dayEndUtc
          )
          .stream()
          .map(this::interviewDto)
          .toList();
 }
 @Override
 public SalesSlotHoldResponse hold(SalesSlotHoldRequest r) {
  ZoneId clientZone = resolveTimeZone(r.timeZone());

  LocalDateTime slotStartUtc = toUtc(r.slotStart(), clientZone);
  LocalDateTime slotEndUtc = toUtc(r.slotEnd(), clientZone);
  LocalDateTime responseDueAtUtc = toUtc(r.responseDueAt(), clientZone);
  Employee e = currentSalesEmployee();
  Long sid = e.getPersonId();
  holds.expireActiveHolds(roomNow());
  assignments.findByStudentPersonIdAndSalesEmployeePersonIdAndAssignmentStatus(r.studentPersonId(), sid, SalesAssignmentStatus.ACTIVE)
          .orElseThrow(() -> HttpException.forbidden("This student is not assigned to your Sales account."));
// Added by Shweta - 2026-10-31
// Validate and check every hold conflict using UTC values only.
  if (!slotEndUtc.isAfter(slotStartUtc)
          || !slotStartUtc.isAfter(roomNow())) {
   throw HttpException.badRequest(
           "Hold must have a future UTC start time and an end after its start."
   );
  }

  if (interviews.existsSalesPersonConflict(
          sid,
          slotStartUtc,
          slotEndUtc,
          SalesInterviewStatus.SCHEDULED)) {
   throw HttpException.conflict(
           "You already have an interview during this slot."
   );
  }

  LocalDateTime roomConflictStart =
          r.interviewMode() == SalesInterviewMode.IN_PERSON
                  ? slotStartUtc.minusMinutes(15)
                  : slotStartUtc;

  LocalDateTime roomConflictEnd =
          r.interviewMode() == SalesInterviewMode.IN_PERSON
                  ? slotEndUtc.plusMinutes(15)
                  : slotEndUtc;

  if (interviews.existsInPersonRoomConflict(
          roomConflictStart,
          roomConflictEnd,
          SalesInterviewStatus.SCHEDULED)) {
   throw HttpException.conflict(
           "The interview room is reserved during this slot."
   );
  }

  if (holds.existsActiveHoldOverlap(
          roomConflictStart,
          roomConflictEnd)) {
   throw HttpException.conflict(
           "This slot overlaps an existing active hold."
   );
  }
  SalesClient c = client(r.clientId());
  SalesClientJob j = job(r.clientJobId(), r.clientId());

// Added by Shweta - 2026-11-17
// Do not allow a slot hold for a locked interview round.
  validateInterviewRoundHierarchy(
          r.studentPersonId(),
          c.getSalesClientId(),
          j == null ? null : j.getSalesClientJobId(),
          r.roundType()
  );

  SalesInterviewSlotHold h = SalesInterviewSlotHold.builder()
          .student(person(r.studentPersonId()))
          .salesPerson(e.getPerson())
          .client(c)
          .contact(contact(r.contactId(), r.clientId()))
          .job(j)
          .roundType(r.roundType().name())
          .interviewMode(r.interviewMode().name())
          .slotStart(slotStartUtc)
          .slotEnd(slotEndUtc)
          .holdStatus("ACTIVE")
          .responseDueAt(responseDueAtUtc)
          .releaseRequestReason(trim(r.reason()))
          .build();

  return holdDto(holds.save(h));
 }
 // Added by Shweta - 2026-10-31
 @Override
 public List<SalesSlotHoldResponse> holdBatch(
         SalesSlotHoldBatchRequest r
 ) {
  Employee e = currentSalesEmployee();
  Long sid = e.getPersonId();

  ZoneId clientZone = resolveTimeZone(r.timeZone());

  holds.expireActiveHolds(roomNow());

  assignments
          .findByStudentPersonIdAndSalesEmployeePersonIdAndAssignmentStatus(
                  r.studentPersonId(),
                  sid,
                  SalesAssignmentStatus.ACTIVE
          )
          .orElseThrow(() ->
                  HttpException.forbidden(
                          "This student is not assigned to your Sales account."
                  )
          );

  List<SalesSlotHoldBatchRequest.Slot> slots =
          new ArrayList<>(r.slots());

  if (slots.isEmpty() || slots.size() > 3) {
   throw HttpException.badRequest(
           "Select between 1 and 3 slot options."
   );
  }

  // Convert every alternate slot into UTC before validation.
  record UtcSlot(
          LocalDateTime start,
          LocalDateTime end
  ) {}

  List<UtcSlot> utcSlots = slots.stream()
          .map(slot -> new UtcSlot(
                  toUtc(slot.slotStart(), clientZone),
                  toUtc(slot.slotEnd(), clientZone)
          ))
          .sorted(Comparator.comparing(UtcSlot::start))
          .toList();

  LocalDateTime responseDueAtUtc = toUtc(
          r.responseDueAt(),
          clientZone
  );

  boolean inPerson =
          r.interviewMode() == SalesInterviewMode.IN_PERSON;

  LocalDateTime nowUtc = roomNow();

  for (int i = 0; i < utcSlots.size(); i++) {

   UtcSlot slot = utcSlots.get(i);

   if (!slot.end().isAfter(slot.start())
           || !slot.start().isAfter(nowUtc)) {
    throw HttpException.badRequest(
            "Every held slot must start in the future and end after it starts."
    );
   }

   for (int j = i + 1; j < utcSlots.size(); j++) {
    UtcSlot other = utcSlots.get(j);

    LocalDateTime firstEnd = inPerson
            ? slot.end().plusMinutes(15)
            : slot.end();

    LocalDateTime secondEnd = inPerson
            ? other.end().plusMinutes(15)
            : other.end();

    if (slot.start().isBefore(secondEnd)
            && firstEnd.isAfter(other.start())) {
     throw HttpException.badRequest(
             "Held slots must not overlap each other."
     );
    }
   }

   if (interviews.existsSalesPersonConflict(
           sid,
           slot.start(),
           slot.end(),
           SalesInterviewStatus.SCHEDULED
   )) {
    throw HttpException.conflict(
            "You already have an interview during one of these slots."
    );
   }

   LocalDateTime conflictStart = inPerson
           ? slot.start().minusMinutes(15)
           : slot.start();

   LocalDateTime conflictEnd = inPerson
           ? slot.end().plusMinutes(15)
           : slot.end();

   if (interviews.existsRoomConflict(
           conflictStart,
           conflictEnd,
           List.of(SalesInterviewStatus.SCHEDULED)
   )) {
    throw HttpException.conflict(
            "This slot conflicts with an already scheduled interview. Please choose another date or time."
    );
   }

   if (holds.existsActiveHoldOverlap(
           conflictStart,
           conflictEnd
   )) {
    throw HttpException.conflict(
            "This slot is already held by another booking. Please choose another date or time."
    );
   }
  }

  SalesClient c = client(r.clientId());
  Person student = person(r.studentPersonId());
  SalesClientContact ct = contact(r.contactId(), r.clientId());
  SalesClientJob j = job(r.clientJobId(), r.clientId());
// Added by Shweta - 2026-11-17
// Apply the same round progression rule to every batch hold.
  validateInterviewRoundHierarchy(
          r.studentPersonId(),
          c.getSalesClientId(),
          j == null ? null : j.getSalesClientJobId(),
          r.roundType()
  );
  String groupId = UUID.randomUUID().toString();

  return utcSlots.stream()
          .map(slot -> holdDto(
                  holds.save(
                          SalesInterviewSlotHold.builder()
                                  .student(student)
                                  .salesPerson(e.getPerson())
                                  .client(c)
                                  .contact(ct)
                                  .job(j)
                                  .roundType(r.roundType().name())
                                  .interviewMode(r.interviewMode().name())
                                  .slotStart(slot.start())
                                  .slotEnd(slot.end())
                                  .holdStatus("ACTIVE")
                                  .holdGroupId(groupId)
                                  .responseDueAt(responseDueAtUtc)
                                  .build()
                  )
          ))
          .toList();
 }
 @Override
 public List<SalesSlotHoldResponse> activeHolds() {
  currentSalesEmployee();

  // Added by Shweta - Remove expired holds from the active list
  holds.expireActiveHolds(roomNow());

  return holds.findByHoldStatusOrderBySlotStartAsc("ACTIVE")
          .stream()
          .map(this::holdDto)
          .toList();
 }

 @Override
 @Transactional
 public List<SalesSlotHoldResponse> teamLeadActiveHolds() {
  expirePastHolds();

  return holds.findByHoldStatusOrderBySlotStartAsc("ACTIVE")
          .stream()
          .map(this::holdDto)
          .toList();
 }
 @Override
 public SalesSlotHoldResponse release(
         Long id,
         SalesSlotReleaseRequest request
 ) {
  SalesInterviewSlotHold hold = holds.findById(id)
          .orElseThrow(() ->
                  HttpException.notFound("Slot hold not found.")
          );

  if (!"ACTIVE".equals(hold.getHoldStatus())) {
   throw HttpException.badRequest(
           "Only an active hold can be released."
   );
  }

  hold.setHoldStatus("RELEASED");
  hold.setReleasedBy(person(currentPersonId()));
  hold.setReleaseReason(request.reason().trim());
  hold.setReleasedAt(roomNow());

  SalesInterviewSlotHold savedHold = holds.save(hold);

  // Remove Team Lead notifications for this released hold
  notificationService.resolveSalesSlotReleaseNotification(id);

  return holdDto(savedHold);
 }

 // Added by Shweta - Notify Team Leads about a requested slot release
 @Override
 public SalesSlotHoldResponse requestRelease(
         Long id,
         SalesSlotReleaseRequest request
 ) {
  Employee employee = currentSalesEmployee();
  Long personId = employee.getPersonId();

  SalesInterviewSlotHold hold = holds.findById(id)
          .orElseThrow(() ->
                  HttpException.notFound("Slot hold not found.")
          );

  if (!"ACTIVE".equals(hold.getHoldStatus())) {
   throw HttpException.badRequest(
           "Only an active hold can have a release request."
   );
  }

  if (hold.getSalesPerson().getPersonId().equals(personId)) {
   throw HttpException.badRequest(
           "This is your own hold. Use Release slot instead."
   );
  }

  if (request.reason() == null || request.reason().isBlank()) {
   throw HttpException.badRequest(
           "Release request reason is required."
   );
  }

  hold.setReleaseRequestedAt(roomNow());
  hold.setReleaseRequestReason(request.reason().trim());

  SalesInterviewSlotHold savedHold = holds.save(hold);

  // Notify Team Leads only after the request has been saved
  notificationService.notifySalesSlotReleaseRequested(savedHold);

  return holdDto(savedHold);
 }

 // Added by Shweta - 21 Oct 2026: Null-safe string normalization
 private String trim(String value) {
  return value == null || value.isBlank()
          ? null
          : value.trim();
 }

 // Added by Shweta - 21 Oct 2026: Map client entity to response DTO
 private SalesClientResponse clientDto(SalesClient client) {
  return new SalesClientResponse(
          client.getSalesClientId(),
          client.getSalesClientName(),
          client.getSalesClientLocation(),
          client.getSalesClientWebsite(),
          client.getSalesClientActive()
  );
 }

 // Added by Shweta - 21 Oct 2026: Map client contact entity to response DTO
 private SalesClientContactResponse contactDto(SalesClientContact contact) {
  return new SalesClientContactResponse(
          contact.getSalesClientContactId(),
          contact.getClient().getSalesClientId(),
          contact.getSalesContactName(),
          contact.getSalesContactEmail(),
          contact.getSalesContactPhone(),
          contact.getSalesContactActive()
  );
 }
 // Added by Shweta - 2026-10-30
 private SalesClientJobResponse jobDto(SalesClientJob job) {

  return new SalesClientJobResponse(
          job.getSalesClientJobId(),
          job.getClient().getSalesClientId(),
          job.getSalesJobId(),
          job.getErpJobCode(),
          job.getSalesJobTitle(),
          job.getSalesJobDescription(),
          job.getSalesJobStatus()
  );
 }

 // Added by Shweta - 21 Oct 2026: Map slot hold entity to response DTO
 private SalesSlotHoldResponse holdDto(SalesInterviewSlotHold hold) {
  return new SalesSlotHoldResponse(
          hold.getSalesInterviewSlotHoldId(),
          hold.getHoldGroupId(),
          hold.getStudent().getPersonId(),
          name(hold.getStudent()),
          hold.getSalesPerson().getPersonId(),
          name(hold.getSalesPerson()),
          hold.getClient().getSalesClientId(),
          hold.getClient().getSalesClientName(),
          hold.getContact() == null
                  ? null
                  : hold.getContact().getSalesClientContactId(),
          hold.getJob() == null
                  ? null
                  : hold.getJob().getSalesClientJobId(),
          hold.getRoundType(),
          hold.getInterviewMode(),
          hold.getSlotStart(),
          hold.getSlotEnd(),
          hold.getHoldStatus(),
          hold.getResponseDueAt(),
          hold.getReleaseRequestReason(),
          hold.getReleaseReason(),
          hold.getConvertedInterview() == null
                  ? null
                  : hold.getConvertedInterview().getInterviewId()
  );
 }

 // Added by Shweta - 2026-11-17
// Enforce sequential interview progression per candidate, client and job.
 private void validateInterviewRoundHierarchy(
         Long studentPersonId,
         Long clientId,
         Long clientJobId,
         SalesInterviewRoundType requestedRound
 ) {
  List<SalesInterview> history =
          interviews.findStudentInterviewHistory(studentPersonId);

  List<SalesInterview> opportunityHistory = history.stream()
          .filter(i ->
                  i.getClient() != null
                          && Objects.equals(
                          i.getClient().getSalesClientId(),
                          clientId
                  )
          )
          .filter(i -> Objects.equals(
                  i.getClientJob() == null
                          ? null
                          : i.getClientJob().getSalesClientJobId(),
                  clientJobId
          ))
          .toList();

  // First interview for a client/job opportunity must be Recruiter Call.
  if (opportunityHistory.isEmpty()) {
   if (requestedRound != SalesInterviewRoundType.RECRUITER_CALL) {
    throw HttpException.badRequest(
            "Recruiter Call must be completed and cleared before scheduling Assessment."
    );
   }

   return;
  }

  // A confirmed selection closes further scheduling for this opportunity.
  boolean selected = opportunityHistory.stream()
          .anyMatch(i ->
                  "SELECTED".equalsIgnoreCase(i.getResult())
          );

  if (selected) {
   throw HttpException.badRequest(
           "Candidate has already been selected for this opportunity."
   );
  }

  // A rejected opportunity cannot progress.
  boolean rejected = opportunityHistory.stream()
          .anyMatch(i ->
                  "REJECTED".equalsIgnoreCase(i.getResult())
          );

  if (rejected) {
   throw HttpException.badRequest(
           "Candidate was rejected for this opportunity."
   );
  }

  // Define the mandatory prerequisite rounds.
  List<SalesInterviewRoundType> requiredRounds =
          switch (requestedRound) {
           case RECRUITER_CALL -> List.of();

           case ASSESSMENT ->
                   List.of(SalesInterviewRoundType.RECRUITER_CALL);

           case TECHNICAL ->
                   List.of(
                           SalesInterviewRoundType.RECRUITER_CALL,
                           SalesInterviewRoundType.ASSESSMENT
                   );

           case MANAGERIAL ->
                   List.of(
                           SalesInterviewRoundType.RECRUITER_CALL,
                           SalesInterviewRoundType.ASSESSMENT,
                           SalesInterviewRoundType.TECHNICAL
                   );

           case HR ->
                   List.of(
                           SalesInterviewRoundType.RECRUITER_CALL,
                           SalesInterviewRoundType.ASSESSMENT,
                           SalesInterviewRoundType.TECHNICAL,
                           SalesInterviewRoundType.MANAGERIAL
                   );

           case FINAL ->
                   List.of(
                           SalesInterviewRoundType.RECRUITER_CALL,
                           SalesInterviewRoundType.ASSESSMENT,
                           SalesInterviewRoundType.TECHNICAL,
                           SalesInterviewRoundType.MANAGERIAL,
                           SalesInterviewRoundType.HR
                   );

           default -> throw HttpException.badRequest(
                   "Unsupported interview round."
           );
          };

  // Each prerequisite must have its latest attempt completed and cleared.
  for (SalesInterviewRoundType requiredRound : requiredRounds) {

   SalesInterview latestRequiredAttempt =
           opportunityHistory.stream()
                   .filter(i -> i.getRoundType() == requiredRound)
                   .max(
                           Comparator.comparing(
                                   SalesInterview::getInterviewId
                           )
                   )
                   .orElse(null);

   if (latestRequiredAttempt == null) {
    throw HttpException.badRequest(
            requiredRound.name().replace("_", " ")
                    + " must be completed and cleared before "
                    + requestedRound.name().replace("_", " ")
                    + "."
    );
   }

   String prerequisiteResult =
           latestRequiredAttempt.getResult() == null
                   ? ""
                   : latestRequiredAttempt.getResult()
                     .trim()
                     .toUpperCase(Locale.ROOT);

   boolean prerequisiteCleared =
           latestRequiredAttempt.getStatus()
                   == SalesInterviewStatus.COMPLETED
                   && Set.of(
                   "NEXT_ROUND_RECOMMENDED",
                   "PASSED"
           ).contains(prerequisiteResult);

   if (!prerequisiteCleared) {
    throw HttpException.badRequest(
            requiredRound.name().replace("_", " ")
                    + " is not cleared yet. Complete that round and select "
                    + "'Recommended for Next Round' before proceeding."
    );
   }
  }

  // Latest interview outcome still controls the overall opportunity.
  SalesInterview latest = opportunityHistory.stream()
          .max(
                  Comparator.comparing(
                          SalesInterview::getScheduledStart,
                          Comparator.nullsFirst(
                                  Comparator.naturalOrder()
                          )
                  ).thenComparing(
                          SalesInterview::getInterviewId
                  )
          )
          .orElseThrow();

  String result = latest.getResult() == null
          ? ""
          : latest.getResult().trim().toUpperCase(Locale.ROOT);

  // Pending feedback must never unlock another interview.
  if ("PENDING".equals(result)) {
   throw HttpException.badRequest(
           "Complete the previous interview feedback before scheduling another round."
   );
  }

  // Reschedule/no-show means the same round must be repeated.
  if (Set.of(
          "INTERVIEW_RESCHEDULED",
          "INTERVIEWER_NO_SHOW",
          "CANDIDATE_NO_SHOW"
  ).contains(result)) {

   if (latest.getRoundType() != requestedRound) {
    throw HttpException.badRequest(
            "The same interview round must be rescheduled."
    );
   }

   return;
  }

  // A held position cannot progress until the hold is resolved.
  if (Set.of(
          "POSITION_ON_HOLD",
          "HOLD_THIS_POSITION",
          "WAIT_FOR_2_WEEKS"
  ).contains(result)) {
   throw HttpException.badRequest(
           "This opportunity is on hold. Resolve the hold before scheduling."
   );
  }

  if (!Set.of(
          "NEXT_ROUND_RECOMMENDED",
          "PASSED"
  ).contains(result)) {
   throw HttpException.badRequest(
           "The previous interview does not permit next-round scheduling."
   );
  }

  if (latest.getRoundType() == requestedRound) {
   throw HttpException.badRequest(
           "Select a different interview round for the next interview."
   );
  }
 }

 private SalesSchedulerInterviewResponse interviewDto(SalesInterview i) {
  Person s = i.getStudent(), p = i.getSalesPerson();
  return new SalesSchedulerInterviewResponse(
          i.getInterviewId(),
          s.getPersonId(),
          name(s),
          p.getPersonId(),
          name(p),
          i.getClient() == null ? null : i.getClient().getSalesClientId(),
          i.getClient() == null ? i.getClientCompanyName() : i.getClient().getSalesClientName(),
          i.getContact() == null ? null : i.getContact().getSalesClientContactId(),
          i.getContact() == null ? null : i.getContact().getSalesContactName(),
          i.getContact() == null ? null : i.getContact().getSalesContactEmail(),
          i.getClientJob() == null ? null : i.getClientJob().getSalesClientJobId(),
          i.getClientJob() == null ? null : i.getClientJob().getSalesJobId(),

          i.getClientJob() == null
                  ? null
                  : i.getClientJob().getErpJobCode(),
          i.getClientJob() == null ? null : i.getClientJob().getSalesJobTitle(),
          i.getRoundType(),
          i.getInterviewMode(),
          i.getScheduledStart(),
          i.getScheduledEnd(),
          i.getDurationMinutes(),
          i.getInterviewNotes(),
          i.getMeetingLink(),
          i.getStatus(),
          i.getResult(),
          i.getInterviewCoordinator() == null
                  ? null : i.getInterviewCoordinator().getPersonId(),

          i.getInterviewCoordinator() == null
                  ? null : name(i.getInterviewCoordinator()),

          i.getInterviewCoordinatorFeedback(),
          i.getInterviewFeedback(),
          i.getOfferReceivedDate(),
          i.getAssignment() == null
                  ? null
                  : i.getAssignment().getSalesStudentAssignmentId()
  );
 }

 private String name(Person p) {
  return ((p.getFirstName() == null ? "" : p.getFirstName()) + " " + (p.getLastName() == null ? "" : p.getLastName())).trim();
 }

 // Added by Shweta - Automatically expire completed slot holds
 private void expirePastHolds() {
  LocalDateTime now = roomNow();

  List<SalesInterviewSlotHold> active =
          holds.findByHoldStatusOrderBySlotStartAsc("ACTIVE");

  for (SalesInterviewSlotHold hold : active) {
   if (!hold.getSlotEnd().isAfter(now)) {
    hold.setHoldStatus("EXPIRED");
    hold.setReleaseReason(
            "Slot expired automatically after its end time."
    );
    hold.setReleasedAt(now);
   }
  }

  holds.saveAll(active.stream()
          .filter(h -> "EXPIRED".equals(h.getHoldStatus()))
          .toList());
 }

 @Override
 @Transactional
 public SalesSchedulerInterviewResponse confirmHold(Long holdId) {
  expirePastHolds();

  Long personId = currentSalesEmployee().getPersonId();

  SalesInterviewSlotHold hold = holds.findById(holdId)
          .orElseThrow(() ->
                  HttpException.notFound("Slot hold not found."));

  if (!"ACTIVE".equals(hold.getHoldStatus())) {
   throw HttpException.badRequest(
           "This hold is no longer active. Refresh the list."
   );
  }

  if (!hold.getSalesPerson().getPersonId().equals(personId)) {
   throw HttpException.forbidden(
           "You can only confirm your own held slot."
   );
  }

  long duration = java.time.Duration.between(
          hold.getSlotStart(), hold.getSlotEnd()
  ).toMinutes();

  if (duration < 15 || duration > 480) {
   throw HttpException.badRequest(
           "The held slot has an invalid duration."
   );
  }

  return schedule(new SalesSchedulerInterviewRequest(
          hold.getStudent().getPersonId(),
          hold.getClient().getSalesClientId(),
          hold.getContact() == null
                  ? null
                  : hold.getContact().getSalesClientContactId(),
          hold.getJob() == null
                  ? null
                  : hold.getJob().getSalesClientJobId(),
          SalesInterviewRoundType.valueOf(hold.getRoundType()),
          SalesInterviewMode.valueOf(hold.getInterviewMode()),
          "UTC",
          hold.getSlotStart(),
          (int) duration,
          null,
          null,
          hold.getSalesInterviewSlotHoldId()
  ));
 }

 // Added by Shweta - 2026-10-24
 // Preserve interview history access after assignment closure.
 @Override
 @Transactional(readOnly = true)
 public List<SalesSchedulerInterviewResponse> interviewHistory(
         Long studentPersonId
 ) {
  Long salesPersonId = currentSalesEmployee().getPersonId();

  boolean hasAssignmentHistory =
          assignments.existsByStudentPersonIdAndSalesEmployeePersonId(
                  studentPersonId,
                  salesPersonId
          );

  if (!hasAssignmentHistory) {
   throw HttpException.forbidden(
           "You are not authorized to view this candidate's interview history."
   );
  }

  // Return only interviews owned by this Sales employee.
  return interviews.findStudentInterviewHistory(studentPersonId)
          .stream()
          .filter(interview ->
                  interview.getSalesPerson() != null
                          && salesPersonId.equals(
                          interview.getSalesPerson().getPersonId()
                  )
          )
          .map(this::interviewDto)
          .toList();
 }

 // Added by Shweta - 2026-10-24
 // Admin can inspect historical interviews for a Sales employee.
 @Override
 @Transactional(readOnly = true)
 public List<SalesSchedulerInterviewResponse> adminInterviewHistory(
         Long salesPersonId,
         Long studentPersonId
 ) {
  boolean hasAssignmentHistory =
          assignments.existsByStudentPersonIdAndSalesEmployeePersonId(
                  studentPersonId,
                  salesPersonId
          );

  if (!hasAssignmentHistory) {
   throw HttpException.notFound(
           "No Sales assignment history found for this candidate."
   );
  }

  return interviews.findStudentInterviewHistory(studentPersonId)
          .stream()
          .filter(interview ->
                  interview.getSalesPerson() != null
                          && salesPersonId.equals(
                          interview.getSalesPerson().getPersonId()
                  )
          )
          .map(this::interviewDto)
          .toList();
 }

 // Added by Shweta - 2026-10-24
 // Fixed interview outcomes with strict backend validation.
 @Override
 @Transactional
 public SalesSchedulerInterviewResponse updateInterviewFeedback(
         Long interviewId,
         SalesInterviewFeedbackRequest request
 ) {
  Employee employee = currentSalesEmployee();

  SalesInterview interview = interviews.findById(interviewId)
          .orElseThrow(() ->
                  HttpException.notFound("Interview not found.")
          );

  // Only the interview's Sales owner can submit feedback.
  if (!employee.getPersonId().equals(
          interview.getSalesPerson().getPersonId())) {
   throw HttpException.forbidden(
           "You are not allowed to update this interview."
   );
  }

  // Added by Shweta - 2026-10-24
  // Candidate must still be actively assigned to this Sales employee.
  assignments
          .findByStudentPersonIdAndSalesEmployeePersonIdAndAssignmentStatus(
                  interview.getStudent().getPersonId(),
                  employee.getPersonId(),
                  SalesAssignmentStatus.ACTIVE
          )
          .orElseThrow(() -> HttpException.forbidden(
                  "Candidate is no longer actively assigned to your Sales account."
          ));

  LocalDateTime scheduledEnd = interview.getScheduledEnd();

  if (scheduledEnd == null || scheduledEnd.isAfter(roomNow())) {
   throw HttpException.badRequest(
           "Feedback can only be submitted after the interview ends."
   );
  }


  boolean flexibleRound =
          interview.getRoundType()
                  == SalesInterviewRoundType.RECRUITER_CALL
                  || interview.getRoundType()
                  == SalesInterviewRoundType.ASSESSMENT;

  boolean immediateFeedbackAllowed =
          flexibleRound
                  && interview.getScheduledStart() == null
                  && interview.getStatus()
                  == SalesInterviewStatus.COMPLETED;

  if (!immediateFeedbackAllowed
          && roomNow().isBefore(scheduledEnd.plusHours(48))) {

   throw HttpException.badRequest(
           "Sales feedback can only be submitted 48 hours after the interview ends."
   );
  }

  if (interview.getStatus() == SalesInterviewStatus.CANCELLED
          || interview.getStatus() == SalesInterviewStatus.NO_SHOW) {
   throw HttpException.badRequest(
           "Feedback is not available for cancelled or no-show interviews."
   );
  }

  if (!"PENDING".equalsIgnoreCase(interview.getResult())) {
   throw HttpException.badRequest(
           "Feedback has already been submitted for this interview."
   );
  }

  // Added by Shweta - 2026-10-24
  // Accept only approved interview outcomes.
  String outcomeValue = request.outcome() == null
          ? ""
          : request.outcome().trim().toUpperCase(Locale.ROOT);

  SalesInterviewResult outcome;

  try {
   outcome = SalesInterviewResult.valueOf(outcomeValue);
  } catch (IllegalArgumentException exception) {
   throw HttpException.badRequest(
           "Invalid interview outcome selected."
   );
  }

  Set<SalesInterviewResult> allowedOutcomes =
          EnumSet.of(
                  SalesInterviewResult.NEXT_ROUND_RECOMMENDED,
                  SalesInterviewResult.SELECTED,
                  SalesInterviewResult.REJECTED,
                  SalesInterviewResult.POSITION_ON_HOLD,
                  SalesInterviewResult.INTERVIEW_RESCHEDULED,
                  SalesInterviewResult.INTERVIEWER_NO_SHOW,
                  SalesInterviewResult.CANDIDATE_NO_SHOW
          );

  if (!allowedOutcomes.contains(outcome)) {
   throw HttpException.badRequest(
           "This interview outcome is no longer supported."
   );
  }


  // Added by Shweta - 2026-10-24
  // Sales outcome is mandatory, but written feedback is optional.
  String feedback = request.feedback() == null
          ? ""
          : request.feedback().trim();

  if (feedback.length() > 10000) {
   throw HttpException.badRequest(
           "Feedback must not exceed 10000 characters."
   );
  }


  // Save the exact enum value.
  interview.setResult(outcome.name());

  // Interview is completed regardless of its business outcome.
  interview.setStatus(SalesInterviewStatus.COMPLETED);

  interview.setInterviewFeedback(
          feedback.isBlank() ? null : feedback
  );

  SalesInterview saved = interviews.save(interview);

  // Resolve existing notifications.
  notificationService.resolveSalesFeedbackNotification(interviewId);
  notificationService.resolveSalesInterviewNotification(interviewId);

  return interviewDto(saved);
 }

 // Added by Shweta - Student's own interview history
 @Override
 @Transactional(readOnly = true)
 public List<SalesSchedulerInterviewResponse> myInterviewHistory() {

  // Uses the authenticated user's personId; no ID from frontend.
  Long studentPersonId = currentPersonId();

  return interviews.findStudentInterviewHistory(studentPersonId)
          .stream()
          .map(this::interviewDto)
          .toList();
 }

 // Added by Shweta - Sales employee can release only their own hold
 @Override
 public SalesSlotHoldResponse releaseOwnHold(
         Long holdId,
         SalesSlotReleaseRequest request
 ) {
  Employee employee = currentSalesEmployee();
  Long personId = employee.getPersonId();

  SalesInterviewSlotHold hold = holds.findById(holdId)
          .orElseThrow(() ->
                  HttpException.notFound("Slot hold not found.")
          );

  if (!"ACTIVE".equals(hold.getHoldStatus())) {
   throw HttpException.badRequest(
           "Only an active hold can be released."
   );
  }

  // Ownership check: employee cannot release another employee's hold.
  if (!hold.getSalesPerson().getPersonId().equals(personId)) {
   throw HttpException.forbidden(
           "You can only release your own held slot. Request the Team Lead to release another employee's slot."
   );
  }

  hold.setHoldStatus("RELEASED");
  hold.setReleasedBy(employee.getPerson());
  hold.setReleaseReason(request.reason().trim());
  hold.setReleasedAt(roomNow());

  return holdDto(holds.save(hold));
 }
// Added by Shweta - 2026-11-17
// Interview Coordinator sees only assigned interviews
// whose interview has ended and feedback is pending.

 @Override
 @Transactional(readOnly = true)
 public List<SalesSchedulerInterviewResponse>
 getCoordinatorPendingFeedback() {

  Long coordinatorPersonId = currentPersonId();

  return interviews.findCoordinatorPendingFeedback(
                  coordinatorPersonId,
                  roomNow(),
                  List.of(
                          SalesInterviewStatus.CANCELLED,
                          SalesInterviewStatus.NO_SHOW
                  )
          )
          .stream()
          .map(this::interviewDto)
          .toList();
 }


// Added by Shweta - 2026-11-17
// Only the assigned Interview Coordinator may submit feedback.

 @Override
 @Transactional
 public SalesSchedulerInterviewResponse updateCoordinatorInterviewFeedback(
         Long interviewId,
         SalesInterviewFeedbackRequest request
 ) {

  Long coordinatorPersonId = currentPersonId();

  SalesInterview interview = interviews.findById(interviewId)
          .orElseThrow(() ->
                  HttpException.notFound("Interview not found.")
          );

  if (interview.getInterviewCoordinator() == null
          || !coordinatorPersonId.equals(
          interview.getInterviewCoordinator().getPersonId()
  )) {

   throw HttpException.forbidden(
           "You are not assigned to this interview."
   );
  }

  LocalDateTime scheduledEnd = interview.getScheduledEnd();

  if (scheduledEnd == null || scheduledEnd.isAfter(roomNow())) {
   throw HttpException.badRequest(
           "Feedback can only be submitted after the interview ends."
   );
  }

  if (interview.getStatus() == SalesInterviewStatus.CANCELLED
          || interview.getStatus() == SalesInterviewStatus.NO_SHOW) {

   throw HttpException.badRequest(
           "Feedback is not available for cancelled or no-show interviews."
   );
  }

  if (interview.getInterviewCoordinatorFeedback() != null
          && !interview.getInterviewCoordinatorFeedback().isBlank()) {

   throw HttpException.conflict(
           "Feedback has already been submitted."
   );
  }

  if (request.feedback() == null
          || request.feedback().isBlank()) {

   throw HttpException.badRequest(
           "Interview feedback is required."
   );
  }

  interview.setInterviewCoordinatorFeedback(
          request.feedback().trim()
  );

  return interviewDto(interviews.save(interview));
 }
    @Override
    @Transactional
    public SalesSchedulerInterviewResponse confirmOffer(
            Long interviewId,
            LocalDate offerReceivedDate
    ) {

        Employee employee = currentSalesEmployee();

        if (offerReceivedDate == null) {
            throw HttpException.badRequest(
                    "Offer received date is required."
            );
        }

        LocalDateTime now = roomNow();

        if (offerReceivedDate.isAfter(now.toLocalDate())) {
            throw HttpException.badRequest(
                    "Offer received date cannot be in the future."
            );
        }

        // Lock interview row to prevent duplicate confirmation.
        SalesInterview interview =
                interviews.findByIdForCompletion(interviewId)
                        .orElseThrow(() ->
                                HttpException.notFound(
                                        "Interview not found."
                                )
                        );

        // Verify interview ownership.
        if (!employee.getPersonId().equals(
                interview.getSalesPerson().getPersonId())) {

            throw HttpException.forbidden(
                    "You cannot confirm another Sales employee's interview."
            );
        }

        // Only completed interviews can be used for offer confirmation.
        if (interview.getStatus() != SalesInterviewStatus.COMPLETED) {

            throw HttpException.badRequest(
                    "Only completed interviews can have an offer confirmed."
            );
        }

        // Only SELECTED outcome is eligible.
        if (!"SELECTED".equalsIgnoreCase(interview.getResult())) {

            throw HttpException.badRequest(
                    "Only SELECTED interviews can have an offer confirmed."
            );
        }

        // Check duplicate confirmation before changing lifecycle stages.
        if (interview.getOfferReceivedDate() != null) {

            throw HttpException.conflict(
                    "Offer has already been confirmed."
            );
        }

        Long studentPersonId =
                interview.getStudent().getPersonId();

        // Lock active assignment rows.
        List<SalesStudentAssignment> activeAssignments =
                assignments.lockActiveAssignments(
                        studentPersonId,
                        SalesAssignmentStatus.ACTIVE
                );

        if (activeAssignments.size() != 1) {

            throw HttpException.conflict(
                    "Candidate must have exactly one ACTIVE Sales assignment."
            );
        }

        SalesStudentAssignment assignment =
                activeAssignments.get(0);

        // Interview must belong to this exact assignment cycle.
        if (interview.getAssignment() == null
                || !Objects.equals(
                interview.getAssignment().getSalesStudentAssignmentId(),
                assignment.getSalesStudentAssignmentId()
        )) {

            throw HttpException.conflict(
                    "This interview does not belong to the candidate's current Sales assignment."
            );
        }

        if (!employee.getPersonId().equals(
                assignment.getSalesEmployee().getPersonId())) {

            throw HttpException.forbidden(
                    "Candidate is not actively assigned to you."
            );
        }

        if (!studentPersonId.equals(
                assignment.getStudent().getPersonId())) {

            throw HttpException.conflict(
                    "Interview and assignment candidate do not match."
            );
        }

        // Lock application row.
        StudentApplication application =
                studentApplications.findByPersonPersonIdForUpdate(
                        studentPersonId
                ).orElseThrow(() ->
                        HttpException.notFound(
                                "Student application not found."
                        )
                );

        // Fetch latest batch enrollment.
        StudentBatch studentBatch =
                studentBatches
                        .findTopByStudentApplicationPersonPersonIdOrderByStudentBatchIdDesc(
                                studentPersonId
                        )
                        .orElseThrow(() ->
                                HttpException.notFound(
                                        "Student batch record not found."
                                )
                        );

        String applicationStageName =
                application.getApplicationStage() != null
                        ? application.getApplicationStage()
                          .getApplicationStageName()
                        : null;

        String batchStageName =
                studentBatch.getApplicationStage() != null
                        ? studentBatch.getApplicationStage()
                          .getApplicationStageName()
                        : null;

        // Both lifecycle records must be COURSE_COMPLETED.
        if (!"COURSE_COMPLETED".equalsIgnoreCase(applicationStageName)
                || !"COURSE_COMPLETED".equalsIgnoreCase(batchStageName)) {

            throw HttpException.conflict(
                    "Only course-completed candidates can be placed. "
                            + "Application stage: " + applicationStageName
                            + ", Batch stage: " + batchStageName
            );
        }

        ApplicationStageMaster placedStage =
                applicationStages
                        .findByApplicationStageName("PLACED")
                        .orElseThrow(() ->
                                new IllegalStateException(
                                        "PLACED stage not found."
                                )
                        );

        // ==========================================
        // APPLICATION STAGE HISTORY
        // ==========================================

        studentStageHistoryService.recordApplicationChange(
                application,
                application.getApplicationStage(),
                placedStage,
                employee.getPerson(),
                "USER",
                "Offer letter received and confirmed by Sales."
        );

        // ==========================================
        // STUDENT BATCH STAGE HISTORY
        // ==========================================

        studentStageHistoryService.recordStudentBatchChange(
                studentBatch,
                studentBatch.getApplicationStage(),
                placedStage,
                employee.getPerson(),
                "USER",
                "Offer letter received and confirmed by Sales."
        );

        // ==========================================
        // UPDATE BOTH LIFECYCLE RECORDS
        // ==========================================

        application.setApplicationStage(placedStage);

        studentBatch.setApplicationStage(placedStage);

        studentApplications.save(application);

        studentBatches.save(studentBatch);

        // ==========================================
        // UPDATE SALES INTERVIEW
        // ==========================================

        interview.setOfferReceivedDate(offerReceivedDate);

        // ==========================================
        // CLOSE CURRENT SALES ASSIGNMENT
        // ==========================================

        assignment.setAssignmentStatus(
                SalesAssignmentStatus.ENDED
        );

        assignment.setEndedAt(now);

        assignment.setEndReason(
                SalesAssignmentEndReason.OFFER_CONFIRMED
        );

        // ==========================================
        // SAVE
        // ==========================================

        interviews.save(interview);

        assignments.save(assignment);

        return interviewDto(interview);
    }
 // Added by Shweta - 2026-10-24
 // Retrieve offers pending confirmation for the logged-in Sales employee.
 @Override
 @Transactional(readOnly = true)
 public List<SalesSchedulerInterviewResponse> pendingOfferConfirmations() {

  Long salesPersonId = currentSalesEmployee().getPersonId();

  return interviews.findPendingOfferConfirmations(salesPersonId)
          .stream()
          .map(this::interviewDto)
          .toList();
 }

 // Added by Shweta - 2026-10-24
 // Sales employee sees only offers belonging to their interviews.
 @Override
 @Transactional(readOnly = true)
 public List<SalesSchedulerInterviewResponse> confirmedOffers() {

  Long salesPersonId = currentSalesEmployee().getPersonId();

  return interviews.findConfirmedOffersBySalesPersonId(
                  salesPersonId
          )
          .stream()
          .map(this::interviewDto)
          .toList();
 }

 // Added by Shweta - 2026-10-24
 // Admin sees confirmed offers for the selected Sales employee.
 @Override
 @Transactional(readOnly = true)
 public List<SalesSchedulerInterviewResponse> adminConfirmedOffers(
         Long salesPersonId
 ) {
  return interviews.findConfirmedOffersBySalesPersonId(
                  salesPersonId
          )
          .stream()
          .map(this::interviewDto)
          .toList();
 }
 // Added by Shweta - 2026-10-27
 @Override
 @Transactional(readOnly = true)
 public List<SalesSchedulerInterviewResponse>
 pendingUnscheduledCompletions() {

  Long salesPersonId = currentSalesEmployee().getPersonId();

  return interviews
          .findPendingUnscheduledCompletions(salesPersonId)
          .stream()
          .map(this::interviewDto)
          .toList();
 }

 // Added by Shweta - 2026-10-28
 @Override
 @Transactional
 public SalesSchedulerInterviewResponse completeUnscheduledInterview(
         Long interviewId,
         LocalDateTime completedAt,
         SalesInterviewFeedbackRequest feedbackRequest
 ) {

  Long salesPersonId =
          currentSalesEmployee().getPersonId();

  if (completedAt == null) {
   throw HttpException.badRequest(
           "Interview completion date and time are required."
   );
  }

  if (feedbackRequest == null
          || feedbackRequest.outcome() == null
          || feedbackRequest.outcome().isBlank()) {

   throw HttpException.badRequest(
           "Interview outcome is required."
   );
  }

  LocalDateTime now = roomNow();

  if (completedAt.isAfter(now)) {
   throw HttpException.badRequest(
           "Future completion date and time are not allowed."
   );
  }

  // Lock the existing interview row.
  SalesInterview interview = interviews
          .findByIdForCompletion(interviewId)
          .orElseThrow(() ->
                  HttpException.notFound(
                          "Interview not found."
                  )
          );

  // Only the assigned Sales employee can complete.
  if (interview.getSalesPerson() == null
          || !salesPersonId.equals(
          interview.getSalesPerson().getPersonId()
  )) {

   throw HttpException.forbidden(
           "You cannot complete another Sales employee's interview."
   );
  }

  // Only flexible rounds are supported.
  boolean flexibleRound =
          interview.getRoundType()
                  == SalesInterviewRoundType.RECRUITER_CALL
                  || interview.getRoundType()
                  == SalesInterviewRoundType.ASSESSMENT;

  if (!flexibleRound) {
   throw HttpException.badRequest(
           "Only Recruiter Call and Assessment support this action."
   );
  }

  // Prevent duplicate completion.
  if (interview.getStatus()
          != SalesInterviewStatus.SCHEDULED
          || interview.getScheduledStart() != null
          || interview.getScheduledEnd() != null) {

   throw HttpException.badRequest(
           "This interview is not awaiting unscheduled completion."
   );
  }

  // Validate existing Sales assignment.
  SalesStudentAssignment assignment =
          interview.getAssignment();

  if (assignment == null
          || assignment.getAssignmentStatus()
          != SalesAssignmentStatus.ACTIVE
          || assignment.getSalesEmployee() == null
          || !salesPersonId.equals(
          assignment.getSalesEmployee().getPersonId()
  )) {

   throw HttpException.forbidden(
           "This candidate is no longer actively assigned to you."
   );
  }

  if (interview.getCreatedAt() != null
          && completedAt.isBefore(
          interview.getCreatedAt()
  )) {

   throw HttpException.badRequest(
           "Completion time cannot be earlier than interview creation."
   );
  }

  // Reuse existing scheduled_end column.
  interview.setScheduledEnd(completedAt);

  interview.setStatus(
          SalesInterviewStatus.COMPLETED
  );

  interview.setResult("PENDING");

  interviews.save(interview);

  return updateInterviewFeedback(
          interviewId,
          feedbackRequest
  );
 }
// Team Lead can see interviews scheduled within the next 24 hours.

 @Override
 @Transactional(readOnly = true)
 public List<SalesSchedulerInterviewResponse>
 getPendingCoordinatorAssignments() {

  LocalDateTime cutoff = roomNow().plusHours(24);

  return interviews.findPendingCoordinatorAssignments(cutoff)
          .stream()
          .map(this::interviewDto)
          .toList();
 }
// Assign only an active, authorized Interview Coordinator.

 @Override
 @Transactional
 public SalesSchedulerInterviewResponse assignInterviewCoordinator(
         Long interviewId,
         Long coordinatorPersonId
 ) {

  if (coordinatorPersonId == null) {
   throw HttpException.badRequest(
           "Please select an Interview Coordinator."
   );
  }

  SalesInterview interview = interviews.findById(interviewId)
          .orElseThrow(() ->
                  HttpException.notFound("Interview not found.")
          );

  if (interview.getStatus() != SalesInterviewStatus.SCHEDULED) {
   throw HttpException.badRequest(
           "Only scheduled interviews can be assigned."
   );
  }

  if (interview.getScheduledStart() == null) {
   throw HttpException.badRequest(
           "Interview must have a scheduled date and time."
   );
  }

  if (interview.getInterviewCoordinator() != null) {
   throw HttpException.conflict(
           "An Interview Coordinator is already assigned."
   );
  }

  Employee coordinator = employeeRepository
          .findActiveInterviewCoordinators()
          .stream()
          .filter(e -> e.getPersonId().equals(coordinatorPersonId))
          .findFirst()
          .orElseThrow(() ->
                  HttpException.badRequest(
                          "Active Interview Coordinator not found."
                  )
          );

  interview.setInterviewCoordinator(coordinator.getPerson());

  return interviewDto(interviews.save(interview));
 }
 // Added by Shweta - 2026-11-17
// Return future assigned interviews that still need coordinator attention.
 @Override
 @Transactional(readOnly = true)
 public List<SalesSchedulerInterviewResponse>
 getCoordinatorUpcomingInterviews() {

  Long coordinatorPersonId = currentPersonId();

  return interviews.findCoordinatorUpcomingInterviews(
                  coordinatorPersonId,
                  roomNow()
          )
          .stream()
          .map(this::interviewDto)
          .toList();
 }
}