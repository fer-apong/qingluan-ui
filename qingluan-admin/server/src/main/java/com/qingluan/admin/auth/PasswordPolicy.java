package com.qingluan.admin.auth;

/**
 * 口令复杂度策略（固定规则，机器校验）：
 * 长度 ≥ 10 且同时包含小写、大写、数字、符号四类字符。
 * 定期更换天数走业务参数 password_max_days（复杂度暂不参数化，保持薄）。
 */
public final class PasswordPolicy {

    private PasswordPolicy() {
    }

    public static final String RULE_TEXT = "口令长度至少 10 位，且需同时包含大写字母、小写字母、数字和符号";

    public static boolean satisfied(String password) {
        if (password == null || password.length() < 10) {
            return false;
        }
        boolean hasLower = false;
        boolean hasUpper = false;
        boolean hasDigit = false;
        boolean hasSymbol = false;
        for (char c : password.toCharArray()) {
            if (Character.isLowerCase(c)) hasLower = true;
            else if (Character.isUpperCase(c)) hasUpper = true;
            else if (Character.isDigit(c)) hasDigit = true;
            else hasSymbol = true;
        }
        return hasLower && hasUpper && hasDigit && hasSymbol;
    }
}
