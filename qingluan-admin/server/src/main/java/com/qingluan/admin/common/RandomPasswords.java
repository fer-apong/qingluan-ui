package com.qingluan.admin.common;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** 随机口令生成（新增用户 / 重置密码 / 首启发放共用）：12 位，保证四类字符各一。 */
public final class RandomPasswords {

    private static final char[] LOWER = "abcdefghijkmnopqrstuvwxyz".toCharArray();
    private static final char[] UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ".toCharArray();
    private static final char[] DIGIT = "23456789".toCharArray();
    private static final char[] SYMBOL = "!@#$%&*".toCharArray();
    private static final SecureRandom RANDOM = new SecureRandom();

    private RandomPasswords() {
    }

    public static String generate() {
        List<Character> chars = new ArrayList<>();
        chars.add(LOWER[RANDOM.nextInt(LOWER.length)]);
        chars.add(UPPER[RANDOM.nextInt(UPPER.length)]);
        chars.add(DIGIT[RANDOM.nextInt(DIGIT.length)]);
        chars.add(SYMBOL[RANDOM.nextInt(SYMBOL.length)]);
        String all = new String(LOWER) + new String(UPPER) + new String(DIGIT) + new String(SYMBOL);
        while (chars.size() < 12) {
            chars.add(all.charAt(RANDOM.nextInt(all.length())));
        }
        Collections.shuffle(chars, RANDOM);
        StringBuilder password = new StringBuilder();
        chars.forEach(password::append);
        return password.toString();
    }
}
