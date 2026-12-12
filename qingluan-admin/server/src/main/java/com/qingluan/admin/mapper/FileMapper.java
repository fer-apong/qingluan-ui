package com.qingluan.admin.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingluan.admin.entity.StoredFile;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface FileMapper extends BaseMapper<StoredFile> {
}
