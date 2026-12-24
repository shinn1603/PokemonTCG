package com.pokevault.modules.catalog;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pokevault.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

@Service
public class PokemonTcgApiService {
    private static final Logger log = LoggerFactory.getLogger(PokemonTcgApiService.class);

    private final AppProperties appProperties;
    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public PokemonTcgApiService(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    public List<CatalogDtos.TcgApiCardPreview> searchExternalCards(String query) {
        if (query == null || query.isBlank()) return List.of();
        try {
            String encoded = URLEncoder.encode("name:\"" + query.trim() + "*\"", StandardCharsets.UTF_8);
            String url = appProperties.getTcgApi().getBaseUrl() + "/cards?q=" + encoded + "&pageSize=12";

            HttpHeaders headers = new HttpHeaders();
            headers.setAccept(List.of(MediaType.APPLICATION_JSON));
            if (appProperties.getTcgApi().getApiKey() != null && !appProperties.getTcgApi().getApiKey().isBlank()) {
                headers.set("X-Api-Key", appProperties.getTcgApi().getApiKey());
            }

            ResponseEntity<String> resp = restTemplate.exchange(url, HttpMethod.GET, new HttpEntity<>(headers), String.class);
            if (!resp.getStatusCode().is2xxSuccessful() || resp.getBody() == null) {
                return List.of();
            }

            JsonNode root = objectMapper.readTree(resp.getBody());
            JsonNode data = root.path("data");
            List<CatalogDtos.TcgApiCardPreview> results = new ArrayList<>();
            for (JsonNode card : data) {
                JsonNode set = card.path("set");
                String subtypes = joinArray(card.path("subtypes"));
                String types = joinArray(card.path("types"));
                Integer hp = card.hasNonNull("hp") && card.path("hp").asText().matches("\\d+")
                        ? Integer.parseInt(card.path("hp").asText()) : null;

                BigDecimal usdMarket = extractMarketUsd(card.path("tcgplayer").path("prices"));
                BigDecimal suggestedVnd = usdMarket != null
                        ? usdMarket.multiply(BigDecimal.valueOf(25500)).setScale(-3, java.math.RoundingMode.HALF_UP)
                        : BigDecimal.valueOf(150_000);

                results.add(new CatalogDtos.TcgApiCardPreview(
                        card.path("id").asText(),
                        card.path("name").asText(),
                        set.path("id").asText("SV"),
                        set.path("name").asText("Scarlet & Violet"),
                        set.path("series").asText("Scarlet & Violet"),
                        card.path("number").asText("") + "/" + set.path("printedTotal").asText(""),
                        card.path("rarity").asText("Holo Rare"),
                        card.path("supertype").asText("Pokémon"),
                        subtypes,
                        types,
                        hp,
                        card.path("artist").asText(""),
                        card.path("images").path("large").asText(card.path("images").path("small").asText("")),
                        suggestedVnd.max(BigDecimal.valueOf(20_000))
                ));
            }
            return results;
        } catch (Exception ex) {
            log.warn("Không thể gọi Pokémon TCG API (fallback kết quả mẫu): {}", ex.getMessage());
            return fallbackPreview(query.trim());
        }
    }

    private String joinArray(JsonNode arr) {
        if (arr == null || !arr.isArray()) return "";
        List<String> items = new ArrayList<>();
        arr.forEach(n -> items.add(n.asText()));
        return String.join(", ", items);
    }

    private BigDecimal extractMarketUsd(JsonNode prices) {
        if (prices == null || prices.isMissingNode()) return null;
        for (String key : List.of("holofoil", "reverseHolofoil", "normal", "1stEditionHolofoil")) {
            JsonNode market = prices.path(key).path("market");
            if (market.isNumber()) {
                return BigDecimal.valueOf(market.asDouble());
            }
        }
        return null;
    }

    private List<CatalogDtos.TcgApiCardPreview> fallbackPreview(String query) {
        return List.of(
                new CatalogDtos.TcgApiCardPreview(
                        "sv3pt5-199", query + " ex", "sv3pt5", "151", "Scarlet & Violet",
                        "199/165", "Special Illustration Rare", "Pokémon", "Stage 2, ex",
                        "Fire", 330, "miki kudo",
                        "https://images.pokemontcg.io/sv3pt5/199_hires.png",
                        BigDecimal.valueOf(3_850_000)
                )
        );
    }
}
