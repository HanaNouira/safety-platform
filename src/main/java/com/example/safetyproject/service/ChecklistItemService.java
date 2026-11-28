package com.example.safetyproject.service;

import com.example.safetyproject.dto.checklist.ChecklistItemRequest;
import com.example.safetyproject.dto.checklist.ChecklistItemResponse;
import com.example.safetyproject.entity.Barrier;
import com.example.safetyproject.entity.ChecklistItem;
import com.example.safetyproject.exception.ResourceNotFoundException;
import com.example.safetyproject.repository.BarrierRepository;
import com.example.safetyproject.repository.ChecklistItemRepository;
import com.example.safetyproject.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ChecklistItemService {

    private final ChecklistItemRepository checklistItemRepository;
    private final BarrierRepository barrierRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    private void logAction(String actionType, String description) {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            userRepository.findByEmail(email).ifPresent(u ->
                auditLogService.log(u.getName(), u.getEmail(),
                        u.getRole() != null ? u.getRole().getRoleName() : "UNKNOWN",
                        actionType, "Checklist", description)
            );
        } catch (Exception ignored) {}
    }

    @Transactional(readOnly = true)
    public List<ChecklistItemResponse> getByBarrier(Integer barrierId) {
        return checklistItemRepository.findByBarrierBarrierId(barrierId)
                .stream().map(this::toResponse).toList();
    }

    @Transactional
    public ChecklistItemResponse create(ChecklistItemRequest request) {
        Barrier barrier = barrierRepository.findById(request.getBarrierId())
                .orElseThrow(() -> new ResourceNotFoundException("Barrier not found: " + request.getBarrierId()));

        ChecklistItem item = ChecklistItem.builder()
                .descriptionC(request.getDescriptionC())
                .checked(request.getChecked())
                .barrier(barrier)
                .build();

        ChecklistItemResponse result = toResponse(checklistItemRepository.save(item));
        logAction("CREATE", "Added checklist item to barrier '" + barrier.getName() + "': " + request.getDescriptionC());
        return result;
    }

    @Transactional
    public ChecklistItemResponse toggleChecked(Integer id) {
        ChecklistItem item = checklistItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Checklist item not found: " + id));
        boolean wasChecked = Boolean.TRUE.equals(item.getChecked());
        item.setChecked(!wasChecked);
        ChecklistItemResponse result = toResponse(checklistItemRepository.save(item));
        String barrierName = item.getBarrier() != null ? item.getBarrier().getName() : "unknown";
        logAction("UPDATE", (wasChecked ? "Unchecked" : "Checked") + " item '" + item.getDescriptionC() + "' on barrier '" + barrierName + "'");
        return result;
    }

    @Transactional
    public ChecklistItemResponse update(Integer id, ChecklistItemRequest request) {
        ChecklistItem item = checklistItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Checklist item not found: " + id));
        String oldDesc = item.getDescriptionC();
        item.setDescriptionC(request.getDescriptionC());
        ChecklistItemResponse result = toResponse(checklistItemRepository.save(item));
        logAction("UPDATE", "Edited checklist item from '" + oldDesc + "' to '" + request.getDescriptionC() + "'");
        return result;
    }

    @Transactional
    public void delete(Integer id) {
        ChecklistItem item = checklistItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Checklist item not found: " + id));
        String desc = item.getDescriptionC();
        String barrierName = item.getBarrier() != null ? item.getBarrier().getName() : "unknown";
        checklistItemRepository.delete(item);
        logAction("DELETE", "Deleted checklist item '" + desc + "' from barrier '" + barrierName + "'");
    }

    private ChecklistItemResponse toResponse(ChecklistItem c) {
        ChecklistItemResponse r = new ChecklistItemResponse();
        r.setItemId(c.getItemId());
        r.setDescriptionC(c.getDescriptionC());
        r.setChecked(c.getChecked());
        r.setBarrierId(c.getBarrier().getBarrierId());
        return r;
    }
}
