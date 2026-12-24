package com.pokevault.modules.inventory;

import com.pokevault.common.ApiResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/inventory")
public class AdminInventoryController {

    private final InventoryService inventoryService;

    public AdminInventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping("/logs")
    public ApiResponse<List<InventoryService.InventoryLogDto>> listLogs(
            @RequestParam(required = false) Long variantId) {
        return ApiResponse.ok(inventoryService.listRecentLogs(variantId));
    }
}
