package com.pokevault.modules.catalog;

import jakarta.persistence.*;

@Entity
@Table(name = "card_metadata")
public class CardMetadata {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false, unique = true)
    private Product product;

    @Column(name = "card_number", length = 40)
    private String cardNumber;

    @Column(length = 80)
    private String rarity;

    @Column(length = 50)
    private String supertype;

    @Column(length = 150)
    private String subtypes;

    @Column(name = "pokemon_type", length = 80)
    private String pokemonType;

    private Integer hp;

    @Column(length = 150)
    private String artist;

    @Column(name = "regulation_mark", length = 20)
    private String regulationMark;

    @Column(name = "external_api_id", length = 100)
    private String externalApiId;

    @Column(name = "extra_attributes", columnDefinition = "TEXT")
    private String extraAttributes;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Product getProduct() { return product; }
    public void setProduct(Product product) { this.product = product; }
    public String getCardNumber() { return cardNumber; }
    public void setCardNumber(String cardNumber) { this.cardNumber = cardNumber; }
    public String getRarity() { return rarity; }
    public void setRarity(String rarity) { this.rarity = rarity; }
    public String getSupertype() { return supertype; }
    public void setSupertype(String supertype) { this.supertype = supertype; }
    public String getSubtypes() { return subtypes; }
    public void setSubtypes(String subtypes) { this.subtypes = subtypes; }
    public String getPokemonType() { return pokemonType; }
    public void setPokemonType(String pokemonType) { this.pokemonType = pokemonType; }
    public Integer getHp() { return hp; }
    public void setHp(Integer hp) { this.hp = hp; }
    public String getArtist() { return artist; }
    public void setArtist(String artist) { this.artist = artist; }
    public String getRegulationMark() { return regulationMark; }
    public void setRegulationMark(String regulationMark) { this.regulationMark = regulationMark; }
    public String getExternalApiId() { return externalApiId; }
    public void setExternalApiId(String externalApiId) { this.externalApiId = externalApiId; }
    public String getExtraAttributes() { return extraAttributes; }
    public void setExtraAttributes(String extraAttributes) { this.extraAttributes = extraAttributes; }
}
