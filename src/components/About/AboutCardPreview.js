import React, { useState } from "react";
import {
  Box,
  Button,
  Collapse,
  Flex,
  Grid,
  HStack,
  Image,
  Text,
  VStack,
} from "@chakra-ui/react";
import {
  FaChevronDown,
  FaChevronUp,
  FaImage,
  FaInstagram,
  FaPlay,
  FaWhatsapp,
} from "react-icons/fa";

const DEFAULT_WA_BASE = "https://wa.me/918807427126";

const isSafeHttpUrl = (value) => {
  if (!value || typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const formatInrPrice = (rawPrice) => {
  if (rawPrice === undefined || rawPrice === null || rawPrice === "") return "";
  const num = Number(rawPrice);
  if (!Number.isFinite(num) || num < 0) return "";
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const parseMediaPlayback = (rawUrl) => {
  if (!isSafeHttpUrl(rawUrl)) return null;
  const clean = rawUrl.trim();
  try {
    const parsed = new URL(clean);
    if (/\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(parsed.pathname)) {
      return { kind: "video", src: clean, externalUrl: clean };
    }
    const host = parsed.hostname.toLowerCase();
    if (host === "instagram.com" || host.endsWith(".instagram.com")) {
      const match = parsed.pathname.match(/^\/(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
      if (match) {
        const segment = match[1].toLowerCase() === "reels" ? "reel" : match[1].toLowerCase();
        return {
          kind: "instagram",
          embedSrc: `https://www.instagram.com/${segment}/${match[2]}/embed/`,
          externalUrl: clean,
        };
      }
    }
  } catch {
    return null;
  }
  return { kind: "link", externalUrl: clean };
};

const deriveInstagramProfileUrl = (handle, explicitUrl) => {
  if (isSafeHttpUrl(explicitUrl)) return explicitUrl.trim();
  const clean = String(handle || "").trim().replace(/^@+/, "");
  if (/^[A-Za-z0-9_.]{1,60}$/.test(clean)) {
    return `https://www.instagram.com/${clean}/`;
  }
  return null;
};

/**
 * Preview of the Customer About Showcase Card mirroring the storefront hierarchy and visual design.
 */
export default function AboutCardPreview({ card }) {
  const [notesExpanded, setNotesExpanded] = useState(false);
  const [isHoveringMedia, setIsHoveringMedia] = useState(false);

  if (!card) return null;

  const formattedPrice = formatInrPrice(card.price);
  const playback = parseMediaPlayback(card.reelUrl);
  const hasReel = Boolean(playback);
  const canPlayInsideOnHover =
    playback?.kind === "video" || playback?.kind === "instagram";
  const igHandle = card.instagramHandle || "@label_aadvi";
  const igUrl = deriveInstagramProfileUrl(igHandle, card.instagramUrl);
  const featureTags = Array.isArray(card.featureTags) ? card.featureTags.filter(Boolean) : [];
  const notesText = String(card.atelierNotes || "").trim();
  const safeInquireUrl = isSafeHttpUrl(card.inquireUrl)
    ? card.inquireUrl.trim()
    : `${DEFAULT_WA_BASE}?text=${encodeURIComponent(
        `Hi! I saw ${card.title || "this design"}${
          card.productCode ? ` (${card.productCode})` : ""
        } on Label Aadvi's About showcase and would like to inquire.`
      )}`;

  const openSafeLink = (url) => {
    if (!isSafeHttpUrl(url)) return;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <Box
      bg="#ffffff"
      border="1.5px solid rgba(181, 143, 154, 0.4)"
      borderRadius="18px"
      boxShadow="0 4px 20px rgba(181, 143, 154, 0.1)"
      p="12px 12px 18px"
      maxW="360px"
      w="100%"
      mx="auto"
      display="flex"
      flexDirection="column"
    >
      {/* Portrait Image Stage */}
      <Box
        position="relative"
        w="100%"
        minH="360px"
        sx={{ aspectRatio: "3 / 4.2" }}
        borderRadius="14px"
        overflow="hidden"
        bg="#f5eae1"
        boxShadow="0 2px 10px rgba(0, 0, 0, 0.08)"
        cursor={hasReel ? "pointer" : "default"}
        onMouseEnter={() => {
          if (canPlayInsideOnHover) setIsHoveringMedia(true);
        }}
        onMouseLeave={() => setIsHoveringMedia(false)}
        onClick={() => hasReel && openSafeLink(card.reelUrl)}
      >
        {card.image ? (
          <Image
            src={card.image}
            alt={card.title || "About Card"}
            w="100%"
            h="100%"
            objectFit="cover"
            objectPosition="center 20%"
          />
        ) : (
          <Flex
            w="100%"
            h="100%"
            minH="360px"
            direction="column"
            align="center"
            justify="center"
            gap={2}
            px={4}
            textAlign="center"
            color="#8a746c"
            bgGradient="linear(to-b, #faf4ef, #efe2d7)"
          >
            <FaImage size={34} color="#c59b6d" />
            <Text fontSize="xs" fontWeight="600">
              No Image Uploaded Yet
            </Text>
            <Text fontSize="11px" color="#9d857d">
              Upload a 3:4 portrait showcase photo
            </Text>
          </Flex>
        )}

        {/* Inline Hover Video / Instagram Reel Embed */}
        {isHoveringMedia && playback?.kind === "video" && (
          <Box
            as="video"
            src={playback.src}
            poster={card.image || undefined}
            autoPlay
            muted
            loop
            playsInline
            position="absolute"
            inset={0}
            w="100%"
            h="100%"
            objectFit="cover"
            zIndex={3}
          />
        )}

        {isHoveringMedia && playback?.kind === "instagram" && (
          <Box
            as="iframe"
            src={playback.embedSrc}
            title={`Instagram Reel preview for ${card.title || "About card"}`}
            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
            allowFullScreen
            position="absolute"
            inset={0}
            w="100%"
            h="100%"
            border="0"
            bg="#000000"
            zIndex={3}
          />
        )}

        {/* Bottom Scrim Vignette */}
        <Box
          position="absolute"
          inset={0}
          pointerEvents="none"
          boxShadow="inset 0 0 0 1px rgba(255, 255, 255, 0.3), inset 0 -56px 50px rgba(33, 14, 18, 0.62)"
        />

        {/* Instagram Pill */}
        <Flex
          position="absolute"
          top="12px"
          left="12px"
          align="center"
          gap="6px"
          bg="rgba(25, 12, 15, 0.72)"
          color="#ffffff"
          border="1px solid rgba(255, 255, 255, 0.25)"
          px="10px"
          py="4px"
          borderRadius="full"
          fontSize="11px"
          fontWeight="500"
          cursor={igUrl ? "pointer" : "default"}
          onClick={(e) => {
            if (igUrl) {
              e.stopPropagation();
              openSafeLink(igUrl);
            }
          }}
        >
          <FaInstagram color="#f4cb77" size={12} />
          <Text noOfLines={1}>{igHandle}</Text>
        </Flex>

        {/* Play Icon only when Reel URL is configured (hides while hovered embed is active) */}
        {hasReel && !(isHoveringMedia && canPlayInsideOnHover) && (
          <Flex
            position="absolute"
            top="12px"
            right="12px"
            w="34px"
            h="34px"
            borderRadius="full"
            bg="#822735"
            border="1.5px solid #ffffff"
            color="#ffffff"
            align="center"
            justify="center"
            boxShadow="0 4px 12px rgba(0, 0, 0, 0.35)"
            zIndex={4}
          >
            <FaPlay size={11} style={{ marginLeft: "2px" }} />
          </Flex>
        )}

        {/* Scrim Footer: Product Code + Price */}
        {(card.productCode || formattedPrice) && !(isHoveringMedia && playback?.kind === "instagram") && (
          <Flex
            position="absolute"
            bottom="12px"
            left="12px"
            right="12px"
            align="center"
            justify="space-between"
            gap={2}
          >
            {card.productCode ? (
              <Box
                bg="rgba(0, 0, 0, 0.62)"
                color="#ffffff"
                px="8px"
                py="3px"
                borderRadius="6px"
                fontSize="10px"
                fontWeight="600"
                letterSpacing="0.1em"
                textTransform="uppercase"
              >
                {card.productCode}
              </Box>
            ) : (
              <Box />
            )}
            {formattedPrice && (
              <Text
                fontFamily="Georgia, serif"
                fontSize="16px"
                fontWeight="700"
                color="#ffffff"
                textShadow="0 1px 4px rgba(0, 0, 0, 0.65)"
              >
                {formattedPrice}
              </Text>
            )}
          </Flex>
        )}
      </Box>

      {/* Card Body */}
      <Flex direction="column" pt="14px" px="6px" flex="1">
        {(card.categoryLabel || card.badge) && (
          <Flex align="center" justify="space-between" gap={2} mb="6px" flexWrap="wrap">
            <Text
              fontSize="10px"
              fontWeight="700"
              letterSpacing="0.14em"
              textTransform="uppercase"
              color="#9e6d28"
            >
              {card.categoryLabel || ""}
            </Text>
            {card.badge && (
              <Box
                bg="#822735"
                color="#ffffff"
                px="9px"
                py="2px"
                borderRadius="full"
                fontSize="10px"
                fontWeight="600"
              >
                {card.badge}
              </Box>
            )}
          </Flex>
        )}

        <Text
          fontFamily="Georgia, serif"
          fontSize="20px"
          fontWeight="600"
          color="#241416"
          lineHeight="1.25"
          mb="4px"
        >
          {card.title || "Untitled Showcase"}
        </Text>

        {card.description && (
          <Text fontSize="13px" color="#6a524a" lineHeight="1.45" mb="10px">
            {card.description}
          </Text>
        )}

        {featureTags.length > 0 && (
          <Flex flexWrap="wrap" gap="6px" mb="12px">
            {featureTags.map((tag, idx) => (
              <Box
                key={`${tag}-${idx}`}
                fontSize="11px"
                color="#442f28"
                bg="#faf8f5"
                border="1px solid rgba(181, 143, 154, 0.35)"
                px="8px"
                py="3px"
                borderRadius="6px"
              >
                {tag}
              </Box>
            ))}
          </Flex>
        )}

        {/* Collapsible Atelier Notes */}
        {notesText && (
          <Box
            mb="14px"
            bg="#faf8f6"
            border="1px solid rgba(181, 143, 154, 0.3)"
            borderRadius="10px"
            overflow="hidden"
          >
            <Flex
              as="button"
              type="button"
              w="100%"
              align="center"
              justify="space-between"
              px="12px"
              py="8px"
              fontSize="11px"
              fontWeight="600"
              letterSpacing="0.08em"
              textTransform="uppercase"
              color="#822735"
              onClick={() => setNotesExpanded((prev) => !prev)}
            >
              <Text>{notesExpanded ? "Hide Details" : "Atelier Notes & Caption"}</Text>
              {notesExpanded ? <FaChevronUp size={10} /> : <FaChevronDown size={10} />}
            </Flex>
            <Collapse in={notesExpanded} animateOpacity>
              <VStack
                align="stretch"
                spacing={1}
                px="12px"
                pb="12px"
                pt="8px"
                borderTop="1px dashed rgba(181, 143, 154, 0.35)"
                fontSize="12px"
                color="#553e37"
              >
                {notesText.split("\n").map((line, i) => (
                  <Text key={i} minH={line.trim() ? undefined : "8px"}>
                    {line}
                  </Text>
                ))}
              </VStack>
            </Collapse>
          </Box>
        )}

        {/* Dual Action Buttons */}
        <Grid
          templateColumns={hasReel ? "1.25fr 1fr" : "1fr"}
          gap="8px"
          mt="auto"
        >
          {hasReel && (
            <Button
              size="sm"
              borderRadius="full"
              bg="#822735"
              color="#ffffff"
              _hover={{ bg: "#631726" }}
              leftIcon={<FaPlay size={9} />}
              fontSize="11px"
              textTransform="uppercase"
              letterSpacing="0.06em"
              onClick={() => openSafeLink(card.reelUrl)}
            >
              Watch Reel
            </Button>
          )}
          <Button
            size="sm"
            borderRadius="full"
            bg="#ffffff"
            color="#822735"
            border="1.5px solid #822735"
            _hover={{ bg: "#822735", color: "#ffffff" }}
            leftIcon={<FaWhatsapp size={13} />}
            fontSize="11px"
            textTransform="uppercase"
            letterSpacing="0.05em"
            onClick={() => openSafeLink(safeInquireUrl)}
          >
            Enquiry
          </Button>
        </Grid>
      </Flex>
    </Box>
  );
}
