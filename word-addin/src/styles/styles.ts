
import type { CSSProperties } from "react";

const colors = {
  primary: "#5145CD",
  primaryDark: "#4035B5",
  primaryLight: "#EEECFF",

  background: "#F6F7FB",
  surface: "#FFFFFF",

  text: "#182230",
  secondary: "#667085",
  muted: "#98A2B3",

  border: "#E7E9F0",

  success: "#16845B",
  successLight: "#E9F8F0",

  danger: "#D92D20",
  dangerLight: "#FEF3F2",

  warning: "#B54708",
  warningLight: "#FFFAEB",
};

export const styles: Record<string, CSSProperties> = {
  // Main application layout
  container: {
    minHeight: "100vh",
    width: "100%",
    boxSizing: "border-box",
    padding: "18px 16px 24px",
    background: colors.background,
    color: colors.text,
    fontFamily:
      '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: "13px",
    lineHeight: 1.5,
  },

  // Application header
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    paddingBottom: "18px",
    marginBottom: "20px",
    borderBottom: `1px solid ${colors.border}`,
  },

  brand: {
    margin: 0,
    fontSize: "19px",
    fontWeight: 800,
    letterSpacing: "-0.7px",
    color: colors.text,
  },

  headerSubtitle: {
    margin: "2px 0 0",
    fontSize: "11px",
    color: colors.secondary,
    fontWeight: 500,
  },

  // Headings
  h2: {
    margin: "0 0 15px",
    fontSize: "19px",
    lineHeight: 1.3,
    fontWeight: 750,
    letterSpacing: "-0.5px",
    color: colors.text,
  },

  // Inputs
  input: {
    display: "block",
    width: "100%",
    boxSizing: "border-box",
    padding: "12px 13px",
    marginBottom: "13px",
    border: `1px solid ${colors.border}`,
    borderRadius: "9px",
    background: colors.surface,
    color: colors.text,
    fontSize: "13px",
    outline: "none",
    transition: "border-color 0.2s ease, box-shadow 0.2s ease",
  },

  // Primary button
  button: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    minHeight: "42px",
    padding: "11px 15px",
    border: "none",
    borderRadius: "9px",
    background: colors.primary,
    color: "#FFFFFF",
    fontSize: "13px",
    fontWeight: 700,
    cursor: "pointer",
    transition: "background 0.2s ease, transform 0.15s ease",
    boxShadow: "0 2px 5px rgba(81, 69, 205, 0.16)",
  },

  // Secondary buttons
  linkButton: {
    display: "block",
    width: "100%",
    padding: "10px",
    marginTop: "8px",
    border: "none",
    background: "transparent",
    color: colors.primary,
    fontSize: "12px",
    fontWeight: 650,
    cursor: "pointer",
  },

  logoutButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "7px 11px",
    border: `1px solid ${colors.border}`,
    borderRadius: "8px",
    background: colors.surface,
    color: colors.secondary,
    fontSize: "11px",
    fontWeight: 650,
    cursor: "pointer",
    whiteSpace: "nowrap",
  },

  // Cards
  card: {
    padding: "15px",
    marginBottom: "12px",
    border: `1px solid ${colors.border}`,
    borderRadius: "12px",
    background: colors.surface,
    boxShadow: "0 2px 8px rgba(16, 24, 40, 0.035)",
  },

  // Text
  muted: {
    color: colors.secondary,
    fontSize: "12px",
  },

  consentText: {
    padding: "15px",
    marginBottom: "18px",
    border: `1px solid ${colors.border}`,
    borderRadius: "10px",
    background: colors.surface,
    color: colors.secondary,
    fontSize: "12px",
    lineHeight: 1.75,
  },

  // Errors
  error: {
    display: "flex",
    alignItems: "flex-start",
    gap: "8px",
    padding: "11px 12px",
    marginBottom: "14px",
    border: "1px solid #FECACA",
    borderRadius: "9px",
    background: colors.dangerLight,
    color: colors.danger,
    fontSize: "12px",
    lineHeight: 1.5,
  },

  dismissError: {
    marginLeft: "auto",
    padding: "0 3px",
    border: "none",
    background: "transparent",
    color: colors.danger,
    fontSize: "16px",
    cursor: "pointer",
  },

  // Information rows
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    padding: "10px 0",
    borderBottom: `1px solid ${colors.border}`,
    fontSize: "12px",
  },

  // Logout confirmation modal
  modalOverlay: {
    position: "fixed",
    inset: 0,
    zIndex: 1000,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "18px",
    background: "rgba(16, 24, 40, 0.55)",
    backdropFilter: "blur(3px)",
  },

  modal: {
    width: "100%",
    maxWidth: "340px",
    boxSizing: "border-box",
    padding: "24px 20px",
    border: `1px solid ${colors.border}`,
    borderRadius: "16px",
    background: colors.surface,
    textAlign: "center",
    boxShadow: "0 20px 50px rgba(16, 24, 40, 0.2)",
  },

  warningIcon: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "42px",
    height: "42px",
    margin: "0 auto 14px",
    borderRadius: "50%",
    background: colors.warningLight,
    color: colors.warning,
    fontSize: "22px",
    fontWeight: 800,
  },

  modalTitle: {
    margin: "0 0 8px",
    color: colors.text,
    fontSize: "18px",
    fontWeight: 750,
  },

  modalText: {
    margin: "0 0 15px",
    color: colors.secondary,
    fontSize: "12px",
    lineHeight: 1.6,
  },

  countdown: {
    margin: "12px 0",
    color: colors.danger,
    fontSize: "30px",
    fontWeight: 800,
    fontVariantNumeric: "tabular-nums",
    letterSpacing: "-1px",
  },

  modalHint: {
    margin: "0 0 18px",
    color: colors.muted,
    fontSize: "11px",
  },

  modalLogout: {
    width: "100%",
    padding: "11px",
    border: "none",
    borderRadius: "9px",
    background: colors.danger,
    color: "#FFFFFF",
    fontSize: "12px",
    fontWeight: 700,
    cursor: "pointer",
  },

  // Compatibility aliases for LogoutWarning.tsx
  overlay: {
    position: "fixed",
    inset: 0,
    zIndex: 1000,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "18px",
    background: "rgba(16, 24, 40, 0.55)",
    backdropFilter: "blur(3px)",
  },

  title: {
    margin: "0 0 8px",
    color: colors.text,
    fontSize: "18px",
    fontWeight: 750,
  },

  description: {
    margin: "0 0 15px",
    color: colors.secondary,
    fontSize: "12px",
    lineHeight: 1.6,
  },

  hint: {
    margin: "0 0 18px",
    color: colors.muted,
    fontSize: "11px",
  },

  stayButton: {
    width: "100%",
    minHeight: "42px",
    padding: "11px",
    marginBottom: "9px",
    border: "none",
    borderRadius: "9px",
    background: colors.primary,
    color: "#FFFFFF",
    fontSize: "12px",
    fontWeight: 700,
    cursor: "pointer",
  },


  // Login screen
 
loginPage: {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  width: "100%",
  maxWidth: "360px",
  minHeight: "calc(100vh - 110px)",
  boxSizing: "border-box",
  padding: "24px 8px",
  margin: "0 auto",
},

loginBrandIcon: {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "76px",
  height: "76px",
  margin: "0 auto 22px",
  borderRadius: "18px",
  background: "#FFFFFF",
  border: "1px solid #E7E9F0",
  boxShadow: "0 5px 18px rgba(16, 24, 40, 0.07)",
  overflow: "hidden",
},

loginLogoImage: {
  display: "block",
  width: "100%",
  height: "100%",
  objectFit: "contain",
  padding: "5px",
  boxSizing: "border-box",
},

loginIntro: {
  width: "100%",
  marginBottom: "24px",
  textAlign: "center",
},

loginEyebrow: {
  display: "block",
  marginBottom: "9px",
  color: "#5145CD",
  fontSize: "10px",
  fontWeight: 800,
  letterSpacing: "1.5px",
  textAlign: "center",
},

loginTitle: {
  margin: "0 0 9px",
  color: "#182230",
  fontSize: "27px",
  lineHeight: 1.2,
  fontWeight: 800,
  letterSpacing: "-1px",
  textAlign: "center",
},

loginDescription: {
  maxWidth: "290px",
  margin: "0 auto",
  color: "#667085",
  fontSize: "12px",
  lineHeight: 1.7,
  textAlign: "center",
},

loginCard: {
  width: "100%",
  boxSizing: "border-box",
  padding: "20px 16px",
  border: "1px solid #E7E9F0",
  borderRadius: "14px",
  background: "#FFFFFF",
  boxShadow: "0 4px 15px rgba(16, 24, 40, 0.045)",
},

loginField: {
  marginBottom: "17px",
},

loginLabel: {
  display: "block",
  marginBottom: "7px",
  color: "#344054",
  fontSize: "11px",
  fontWeight: 700,
},

passwordLabelRow: {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
},

passwordInputWrapper: {
  display: "flex",
  alignItems: "center",
  width: "100%",
  boxSizing: "border-box",
  border: "1px solid #E7E9F0",
  borderRadius: "9px",
  background: "#FFFFFF",
  overflow: "hidden",
},

passwordInput: {
  flex: 1,
  minWidth: 0,
  padding: "12px 11px",
  border: "none",
  outline: "none",
  background: "transparent",
  color: "#182230",
  fontSize: "12px",
},

passwordToggle: {
  padding: "10px",
  border: "none",
  background: "transparent",
  color: "#5145CD",
  fontSize: "11px",
  fontWeight: 700,
  cursor: "pointer",
},

loginButton: {
  position: "relative",
  marginTop: "5px",
  minHeight: "45px",
},

loginButtonArrow: {
  position: "absolute",
  right: "15px",
  fontSize: "17px",
},

loginFooter: {
  width: "100%",
  marginTop: "22px",
  textAlign: "center",
},

loginSecurity: {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "7px",
  color: "#667085",
  fontSize: "10px",
  fontWeight: 650,
},

securityDot: {
  width: "7px",
  height: "7px",
  borderRadius: "50%",
  background: "#16A36A",
},

loginFooterText: {
  maxWidth: "280px",
  margin: "9px auto 0",
  color: "#98A2B3",
  fontSize: "10px",
  lineHeight: 1.6,
},

};

