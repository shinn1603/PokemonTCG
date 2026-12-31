package com.pokevault.modules.storefront;

import jakarta.persistence.*;

@Entity
@Table(name = "support_faqs")
public class SupportFaq {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 255)
    private String question;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String keywords;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String answer;

    @Column(name = "related_product_type", length = 30)
    private String relatedProductType;

    @Column(name = "show_as_quick_prompt", nullable = false)
    private Boolean showAsQuickPrompt = true;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 0;

    @Column(nullable = false)
    private Boolean active = true;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getQuestion() { return question; }
    public void setQuestion(String question) { this.question = question; }
    public String getKeywords() { return keywords; }
    public void setKeywords(String keywords) { this.keywords = keywords; }
    public String getAnswer() { return answer; }
    public void setAnswer(String answer) { this.answer = answer; }
    public String getRelatedProductType() { return relatedProductType; }
    public void setRelatedProductType(String relatedProductType) { this.relatedProductType = relatedProductType; }
    public Boolean getShowAsQuickPrompt() { return showAsQuickPrompt; }
    public void setShowAsQuickPrompt(Boolean showAsQuickPrompt) { this.showAsQuickPrompt = showAsQuickPrompt; }
    public Integer getSortOrder() { return sortOrder; }
    public void setSortOrder(Integer sortOrder) { this.sortOrder = sortOrder; }
    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
}
