package com.idse.beta.resume.web;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartFile;

import com.idse.beta.config.AuthenticatedUser;
import com.idse.beta.config.RateLimitExceededException;
import com.idse.beta.resume.service.InvalidResumeException;
import com.idse.beta.resume.service.ReportNotFoundException;
import com.idse.beta.resume.service.ReportStateException;
import com.idse.beta.resume.service.ResumeLimitException;
import com.idse.beta.resume.service.ResumeService;
import com.idse.beta.resume.service.ResumeService.AnswerInput;
import com.idse.beta.resume.service.ResumeService.ExtractedCv;
import com.idse.beta.resume.service.ResumeService.ReportSummary;
import com.idse.beta.resume.service.ResumeService.ReportView;
import com.idse.beta.resume.service.ResumeUnavailableException;

/** HTTP entry point of the Resume Report (PDR-004). Every report belongs to the logged-in user. */
@RestController
public class ResumeController {

    private static final Logger log = LoggerFactory.getLogger(ResumeController.class);

    /** POST /api/resume/reports: the text the user confirmed. */
    record CreateRequest(String text) {
    }

    /** POST /api/resume/reports/{id}/answers. A blank answer means skipped. */
    record AnswersRequest(List<AnswerInput> answers) {
    }

    private final ResumeService resumes;

    public ResumeController(ResumeService resumes) {
        this.resumes = resumes;
    }

    /** Reads a PDF in memory and returns its text, so the user can check what will be sent. Nothing is saved. */
    @PostMapping(value = "/api/resume/extract", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ExtractedCv extract(@RequestParam("file") MultipartFile file) throws IOException {
        return resumes.extractText(file.getBytes());
    }

    @PostMapping("/api/resume/reports")
    @ResponseStatus(HttpStatus.CREATED)
    public ReportView create(@AuthenticationPrincipal AuthenticatedUser user, @RequestBody CreateRequest body) {
        return resumes.createReport(user.id(), body.text());
    }

    @GetMapping("/api/resume/reports")
    public List<ReportSummary> list(@AuthenticationPrincipal AuthenticatedUser user) {
        return resumes.list(user.id());
    }

    @GetMapping("/api/resume/reports/{id}")
    public ReportView get(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        return resumes.get(user.id(), id);
    }

    @PostMapping("/api/resume/reports/{id}/answers")
    public ReportView answers(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id, @RequestBody AnswersRequest body) {
        return resumes.submitAnswers(user.id(), id, body.answers());
    }

    @PostMapping("/api/resume/reports/{id}/retry")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public ReportView retry(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        return resumes.retry(user.id(), id);
    }

    @DeleteMapping("/api/resume/reports/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable UUID id) {
        resumes.delete(user.id(), id);
    }

    @ExceptionHandler(RateLimitExceededException.class)
    @ResponseStatus(HttpStatus.TOO_MANY_REQUESTS)
    public Map<String, String> tooFast(RateLimitExceededException e) {
        return Map.of("error", e.getMessage());
    }

    @ExceptionHandler(InvalidResumeException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> badRequest(InvalidResumeException e) {
        return Map.of("error", e.getMessage());
    }

    @ExceptionHandler(ReportNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public Map<String, String> notFound(ReportNotFoundException e) {
        return Map.of("error", e.getMessage());
    }

    @ExceptionHandler(ReportStateException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public Map<String, String> conflict(ReportStateException e) {
        return Map.of("error", e.getMessage());
    }

    @ExceptionHandler(ResumeLimitException.class)
    @ResponseStatus(HttpStatus.TOO_MANY_REQUESTS)
    public Map<String, String> tooMany(ResumeLimitException e) {
        return Map.of("error", e.getMessage());
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    @ResponseStatus(HttpStatus.PAYLOAD_TOO_LARGE)
    public Map<String, String> tooLarge(MaxUploadSizeExceededException e) {
        return Map.of("error", "The file is larger than 2 MB.");
    }

    @ExceptionHandler(ResumeUnavailableException.class)
    @ResponseStatus(HttpStatus.BAD_GATEWAY)
    public Map<String, String> unavailable(ResumeUnavailableException e) {
        log.warn("Resume model call failed: {}", e.getMessage(), e.getCause());
        return Map.of("error", e.getMessage());
    }
}
